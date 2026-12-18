using System.Globalization;

using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.CertificateSpecifications;
using Aiaetar.Repository.Specifications.PeopleSpecifications;
using Aiaetar.Repository.Specifications.ProgramSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.CertificateService.Dtos;
using Aiaetar.Services.Services.GroupIssueService.Dtos;
using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Services.GroupIssueService;

// Issues one certificate per selected person. For a program-based template the course is an existing program or
// one typed by hand (created as a draft when no title matches); whoever has no paid registration in it is
// registered in a cohort opened for this issue, recorded as paid (the institute's decision for these courses), so
// the certificate can go to approval. Each person is issued in a scope and transaction of their own, like a bulk
// issue row: one refusal (a certificate that already exists) doesn't undo the others.
public class GroupIssueService(
    IUnitOfWork unitOfWork,
    IProgramService programs,
    ICohortService cohorts,
    IServiceScopeFactory scopeFactory,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<GroupIssueService> logger) : IGroupIssueService
{
    private const string PaymentRef = "GROUP-ISSUE";

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<GroupIssueResultDto>> IssueAsync(Guid callerId, GroupIssueDto dto)
    {
        var personIds = dto.PersonIds.Distinct().ToList();
        logger.LogInformation("User {CallerId} issuing {TemplateCode} to {Count} people", callerId, dto.TemplateCode, personIds.Count);

        var template = await unitOfWork.Repository<CertificateTemplate, Guid>()
            .GetByIdWithSpecAsync(new CertificateTemplateWithSpecs(dto.TemplateCode.ToUpperInvariant()));
        if (template is null || !template.IsActive || template.HolderKind == TemplateHolderKind.Facility)
            return Fail(localizer["Certificates.TemplateUnavailable"], "Certificates.TemplateUnavailable", 400);

        var result = new GroupIssueResultDto();
        var enrollments = new Dictionary<Guid, Guid>();
        Guid? cohortId = null;
        if (template.RequiresEnrollment)
        {
            var (program, created, programError) = await ResolveProgramAsync(dto);
            if (programError is not null)
                return programError;
            result.ProgramId = program!.Id;
            result.ProgramCreated = created;

            // A person already eligible in this program keeps that registration (its cohort and dates).
            var eligible = await unitOfWork.Repository<Enrollment, Guid>()
                .ListAllWithSpecAsync(EnrollmentWithSpecs.EligibleInProgram(program.Id, personIds));
            foreach (var enrollment in eligible.OrderBy(e => e.CreatedAt))
                enrollments[enrollment.PersonId] = enrollment.Id;

            if (personIds.Any(id => !enrollments.ContainsKey(id)))
            {
                var today = DateOnly.FromDateTime(Now);
                var cohort = await cohorts.CreateAsync(new CreateCohortDto
                {
                    ProgramId = program.Id, Type = nameof(CohortType.Open), Status = nameof(CohortStatus.Completed),
                    StartDate = today, EndDate = today, Fee = 0,
                });
                if (!cohort.Success || cohort.Data is null)
                    return Fail(cohort.Message ?? string.Empty, cohort.ErrorCode ?? "Server.Error", cohort.StatusCode);
                cohortId = cohort.Data.Id;
            }
        }

        foreach (var personId in personIds)
        {
            var item = await IssueOneAsync(callerId, dto, template.TypeCode, personId, enrollments.GetValueOrDefault(personId), cohortId);
            result.Items.Add(item);
        }

        result.Issued = result.Items.Count(i => i.CertificateId is not null);
        result.Failed = result.Items.Count - result.Issued;
        return ServiceResult<GroupIssueResultDto>.Ok(result, localizer["GroupIssue.Done", result.Issued, result.Failed]);
    }

    private async Task<(TrainingProgram? Program, bool Created, ServiceResult<GroupIssueResultDto>? Error)> ResolveProgramAsync(GroupIssueDto dto)
    {
        var repository = unitOfWork.Repository<TrainingProgram, Guid>();
        if (dto.ProgramId is { } programId)
        {
            var byId = await repository.GetByIdAsync(programId);
            return byId is null ? (null, false, Fail(localizer["Programs.NotFound"], "Programs.NotFound", 404)) : (byId, false, null);
        }

        var title = dto.CourseTitle?.Trim();
        if (string.IsNullOrEmpty(title))
            return (null, false, Fail(localizer["GroupIssue.CourseRequired"], "GroupIssue.CourseRequired", 400,
                new() { ["courseTitle"] = [localizer["GroupIssue.CourseRequired"]] }));

        if (await repository.GetByIdWithSpecAsync(ProgramWithSpecs.ByTitle(title.ToLower(CultureInfo.InvariantCulture))) is { } existing)
            return (existing, false, null);

        // A typed Arabic title is the Arabic name and stands in for the English one until someone edits the draft.
        var arabic = title.Any(c => c is >= '\u0600' and <= '\u06FF');
        var created = await programs.CreateAsync(new CreateProgramDto
        {
            Code = $"PRG-{Now:yyMMdd}-{Convert.ToHexString(Guid.NewGuid().ToByteArray(), 0, 2)}",
            Title = title,
            TitleAr = arabic ? title : null,
            Category = nameof(ProgramCategory.Course),
            Status = nameof(ProgramStatus.Draft),
        });
        if (!created.Success || created.Data is null)
            return (null, false, Fail(created.Message ?? string.Empty, created.ErrorCode ?? "Server.Error", created.StatusCode));

        logger.LogInformation("Created draft program {ProgramId} from the typed course {Title}", created.Data.Id, title);
        return (await repository.GetByIdAsync(created.Data.Id), true, null);
    }

    private async Task<GroupIssueItemDto> IssueOneAsync(Guid callerId, GroupIssueDto dto, string templateCode, Guid personId, Guid enrollmentId, Guid? cohortId)
    {
        await using var scope = scopeFactory.CreateAsyncScope();
        var services = scope.ServiceProvider;
        var scoped = services.GetRequiredService<IUnitOfWork>();
        var certificates = services.GetRequiredService<ICertificateService>();
        await using var transaction = await scoped.BeginTransactionAsync();
        try
        {
            Guid? enrollment = enrollmentId == Guid.Empty ? null : enrollmentId;
            if (enrollment is null && cohortId is { } cohort)
            {
                var person = await scoped.Repository<Person, Guid>().GetByIdWithSpecAsync(new PersonWithSpecs(personId));
                if (person is null)
                    return await FailedAsync(localizer["People.NotFound"], "People.NotFound");
                enrollment = (await RegisterAsync(scoped, person, cohort, callerId)).Id;
                await scoped.SaveChangesAsync();
            }

            var draft = await certificates.CreateDraftAsync(callerId, new CreateCertificateDraftDto
            {
                TemplateCode = templateCode,
                PersonId = personId,
                EnrollmentId = enrollment,
                Fields = dto.Fields,
                EligibilityConfirmed = dto.EligibilityConfirmed,
            });
            if (!draft.Success || draft.Data is null)
                return await FailedAsync(draft.Message, draft.ErrorCode);

            if (dto.Submit)
            {
                var submitted = await certificates.SubmitAsync(callerId, draft.Data.Id);
                if (!submitted.Success)
                    return await FailedAsync(submitted.Message, submitted.ErrorCode);
            }

            await scoped.CommitAsync();
            return new GroupIssueItemDto { PersonId = personId, CertificateId = draft.Data.Id };
        }
        catch
        {
            await scoped.RollbackAsync();
            throw;
        }

        async Task<GroupIssueItemDto> FailedAsync(string? message, string? code)
        {
            await scoped.RollbackAsync();
            logger.LogWarning("Group issue skipped person {PersonId}: {ErrorCode}", personId, code);
            return new GroupIssueItemDto { PersonId = personId, ErrorCode = code, Message = message };
        }
    }

    // Registered, completed and paid in one step, without the registration email: there is nothing left to pay.
    private async Task<Enrollment> RegisterAsync(IUnitOfWork scoped, Person person, Guid cohortId, Guid callerId)
    {
        var now = Now;
        var enrollment = new Enrollment
        {
            CohortId = cohortId, PersonId = person.Id, Fee = 0, PaidAmount = 0, PaymentRef = PaymentRef,
            Status = EnrollmentStatus.Completed, CompletedAt = now,
            PaymentStatus = PaymentStatus.Confirmed, PaymentDecidedById = callerId, PaymentDecidedAt = now,
            CreatedById = callerId, CreatedAt = now, UpdatedAt = now,
        };
        if (person.Roles.All(r => r.Role != PersonRoleType.Trainee))
            person.Roles.Add(new PersonRole { Role = PersonRoleType.Trainee, CreatedAt = now, UpdatedAt = now });
        await scoped.Repository<Enrollment, Guid>().AddAsync(enrollment);
        return enrollment;
    }

    private static ServiceResult<GroupIssueResultDto> Fail(string message, string code, int status, Dictionary<string, string[]>? errors = null) =>
        ServiceResult<GroupIssueResultDto>.Fail(message, code, status, errors);
}
