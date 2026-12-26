using System.Globalization;

using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Repository.Specifications.ProgramSpecifications;
using Aiaetar.Repository.Specifications.RegistrationSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.BulkIssueService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Services.RegistrationService.Dtos;
using Aiaetar.Services.Services.StepUpService;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.RegistrationService;

// Every program can have a public registration page with its own questions, and its own list of requests.
public class RegistrationService(
    IUnitOfWork unitOfWork,
    IInAppNotificationService inApp,
    IStepUpService stepUp,
    IOptions<UrlSettings> urls,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<RegistrationService> logger) : IRegistrationService
{
    public const int MaxExport = 10_000;

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<PublicRegistrationPageDto>> GetPublicPageAsync(string slug)
    {
        var page = await BySlugAsync(slug);
        if (page is null)
            return ServiceResult<PublicRegistrationPageDto>.NotFound(localizer["RegistrationPages.NotFound"], "RegistrationPages.NotFound");

        var program = page.Program!;
        return ServiceResult<PublicRegistrationPageDto>.Ok(new PublicRegistrationPageDto
        {
            Slug = page.Slug,
            IsOpen = page.IsOpen,
            Title = LocalizedText.Pick(program.Title, program.TitleAr),
            Description = Either(program.Description, program.DescriptionAr),
            Hours = program.Hours,
            FeeText = Either(page.FeeText, page.FeeTextAr),
            Fee = program.Fee,
            Modules = program.Modules.OrderBy(m => m.Order).Select(m => new PublicRegistrationModuleDto
            {
                Title = LocalizedText.Pick(m.Title, m.TitleAr),
                Text = Either(m.Objectives, m.ObjectivesAr),
            }).ToList(),
            Receives = (Either(page.Receives, page.ReceivesAr) ?? string.Empty)
                .Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToList(),
            Questions = page.Questions.Select(q => new PublicRegistrationQuestionDto
            {
                Id = q.Id,
                Label = Either(q.Label, q.LabelAr)!,
                Type = q.Type.ToString(),
                Required = q.Required,
                Options = q.Options,
            }).ToList(),
        });
    }

    public async Task<ServiceResult> SubmitAsync(string slug, CreateRegistrationDto dto)
    {
        // A bot fills every field it finds. Answer as if it worked and store nothing, so it learns nothing.
        if (!string.IsNullOrWhiteSpace(dto.Website))
            return ServiceResult.Ok(localizer["Registrations.Sent"]);

        var page = await BySlugAsync(slug);
        if (page is null)
            return ServiceResult.NotFound(localizer["RegistrationPages.NotFound"], "RegistrationPages.NotFound");
        if (!page.IsOpen)
            return ServiceResult.Conflict(localizer["RegistrationPages.Closed"], "RegistrationPages.Closed");

        // The questions live in the database, so their rules are checked here rather than in the validator.
        var errors = new Dictionary<string, string[]>();
        var answers = new List<RegistrationAnswer>();
        foreach (var question in page.Questions)
        {
            var value = dto.Answers.GetValueOrDefault(question.Id)?.Trim() ?? string.Empty;
            if (AnswerError(question, value) is { } error)
                errors[$"answers.{question.Id}"] = [error];
            answers.Add(new RegistrationAnswer { QuestionId = question.Id, Question = question.LabelAr, Value = value });
        }
        if (errors.Count > 0)
            return ServiceResult.ValidationError(errors, localizer["Validation.Failed"]);

        var now = Now;
        var registration = new Registration
        {
            PageId = page.Id,
            Name = dto.Name!.Trim(),
            Email = dto.Email!.Trim().ToLowerInvariant(),
            Phone = dto.Phone!.Trim(),
            Answers = answers,
            CreatedAt = now,
            UpdatedAt = now,
        };
        await unitOfWork.Repository<Registration, Guid>().AddAsync(registration);
        // QueueAsync and PublishAsync guard themselves: a notification never costs the visitor their request.
        await inApp.QueueAsync(InAppNotificationEvents.RegistrationReceived(registration, page.Program!));
        await unitOfWork.SaveChangesAsync();
        await inApp.PublishAsync();
        return ServiceResult.Ok(localizer["Registrations.Sent"]);
    }

    private string? AnswerError(RegistrationQuestion question, string value)
    {
        if (value.Length == 0)
            return question.Required ? localizer["Validation.Required"].Value : null;
        var max = question.Type == RegistrationQuestionType.LongText ? 1500 : 300;
        return question.Type switch
        {
            _ when value.Length > max => localizer["Validation.MaxLength", max].Value,
            RegistrationQuestionType.Choice when !question.Options.Contains(value) => localizer["Validation.UnknownOption"].Value,
            RegistrationQuestionType.Number when !decimal.TryParse(value, NumberStyles.Number, CultureInfo.InvariantCulture, out _) => localizer["Validation.Number"].Value,
            RegistrationQuestionType.Date when !DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _) => localizer["Validation.Date"].Value,
            _ => null,
        };
    }

    public async Task<ServiceResult<IReadOnlyList<RegistrationPageProfileDto>>> GetPagesAsync()
    {
        var pages = await unitOfWork.Repository<RegistrationPage, Guid>().ListAllWithSpecAsync(RegistrationPageWithSpecs.All());
        var counts = await unitOfWork.CountRegistrationsAsync();
        return ServiceResult<IReadOnlyList<RegistrationPageProfileDto>>.Ok(pages.Select(p => new RegistrationPageProfileDto
        {
            ProgramId = p.ProgramId,
            ProgramTitle = TitleOf(p.Program!),
            Slug = p.Slug,
            Url = urls.Value.SiteLink($"register/{p.Slug}"),
            IsOpen = p.IsOpen,
            Counts = CountsOf(p.Id, counts),
        }).ToList());
    }

    public async Task<ServiceResult<RegistrationPageDetailsDto>> GetPageAsync(Guid programId)
    {
        var page = await ForProgramAsync(programId);
        if (page is not null)
            return ServiceResult<RegistrationPageDetailsDto>.Ok(await ToDetailsAsync(page, page.Program!));

        var program = await unitOfWork.Repository<TrainingProgram, Guid>().GetByIdWithSpecAsync(new ProgramWithSpecs(programId));
        return program is null
            ? ProgramNotFound<RegistrationPageDetailsDto>(programId)
            : ServiceResult<RegistrationPageDetailsDto>.Ok(new RegistrationPageDetailsDto
            {
                ProgramId = programId,
                ProgramTitle = TitleOf(program),
                Slug = program.Code.ToLowerInvariant(),
                Url = urls.Value.SiteLink("register/"),
                IsOpen = true,
            });
    }

    public async Task<ServiceResult<RegistrationPageDetailsDto>> SavePageAsync(Guid programId, UpdateRegistrationPageDto dto)
    {
        logger.LogInformation("Saving the registration page of program {ProgramId}", programId);
        var program = await unitOfWork.Repository<TrainingProgram, Guid>().GetByIdWithSpecAsync(new ProgramWithSpecs(programId));
        if (program is null)
            return ProgramNotFound<RegistrationPageDetailsDto>(programId);

        var slug = dto.Slug.Trim().ToLowerInvariant();
        var repo = unitOfWork.Repository<RegistrationPage, Guid>();
        // A page of a deleted program still holds its address: it may be restored with it.
        if (await repo.CountWithSpecAsync(new RegistrationSlugTaken(slug, programId)) > 0)
        {
            logger.LogWarning("Registration address {Slug} is already used", slug);
            return ServiceResult<RegistrationPageDetailsDto>.Fail(localizer["RegistrationPages.SlugExists"], "RegistrationPages.SlugExists", 409,
                new() { ["slug"] = [localizer["RegistrationPages.SlugExists"]] });
        }

        var now = Now;
        var page = await ForProgramAsync(programId);
        if (page is null)
        {
            page = new RegistrationPage { ProgramId = programId, Slug = slug, CreatedAt = now };
            await repo.AddAsync(page);
        }

        // A known question keeps its id, so the answers it already has stay under it; anything else is a new question.
        var known = page.Questions.Select(q => q.Id).ToHashSet();
        page.Questions = dto.Questions.Select(q =>
        {
            var type = Enum.Parse<RegistrationQuestionType>(q.Type, true);
            return new RegistrationQuestion
            {
                Id = q.Id is { } id && known.Remove(id) ? id : Guid.CreateVersion7(),
                LabelAr = q.LabelAr.Trim(),
                Label = Clean(q.Label),
                Type = type,
                Required = q.Required,
                Options = type == RegistrationQuestionType.Choice
                    ? q.Options.Select(o => o.Trim()).Where(o => o.Length > 0).Distinct().ToList()
                    : [],
            };
        }).ToList();
        page.Slug = slug;
        page.IsOpen = dto.IsOpen;
        page.FeeTextAr = Clean(dto.FeeTextAr);
        page.FeeText = Clean(dto.FeeText);
        page.ReceivesAr = Clean(dto.ReceivesAr);
        page.Receives = Clean(dto.Receives);
        page.UpdatedAt = now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<RegistrationPageDetailsDto>.Ok(await ToDetailsAsync(page, program), localizer["RegistrationPages.Saved"]);
    }

    public async Task<ServiceResult<PaginatedResultDto<RegistrationProfileDto>>> GetAsync(Guid programId, RegistrationQueryDto query)
    {
        var page = await ForProgramAsync(programId);
        if (page is null)
            return ProgramNotFound<PaginatedResultDto<RegistrationProfileDto>>(programId);

        var paging = new PaginationSpecification
        {
            PageIndex = Math.Max(1, query.PageIndex),
            PageSize = query.PageSize is < 1 or > 100 ? 20 : query.PageSize,
        };
        var spec = new RegistrationWithSpecs(page.Id, StatusOf(query.Status), query.Search, paging);
        var repo = unitOfWork.Repository<Registration, Guid>();
        var items = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);
        return ServiceResult<PaginatedResultDto<RegistrationProfileDto>>.Ok(new PaginatedResultDto<RegistrationProfileDto>(
            items.Select(x => Fill(new RegistrationProfileDto(), x)).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<RegistrationDetailsDto>> GetAsync(Guid id)
    {
        var registration = await ByIdAsync(id);
        return registration is null ? NotFound(id) : ServiceResult<RegistrationDetailsDto>.Ok(ToDetails(registration));
    }

    public async Task<ServiceResult<RegistrationDetailsDto>> SetStatusAsync(Guid id, UpdateRegistrationStatusDto dto)
    {
        logger.LogInformation("Setting registration {RegistrationId} to {Status}", id, dto.Status);
        var registration = await ByIdAsync(id);
        if (registration is null)
            return NotFound(id);

        registration.Status = Enum.Parse<RegistrationStatus>(dto.Status, true);
        registration.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<RegistrationDetailsDto>.Ok(ToDetails(registration), localizer["Registrations.StatusChanged"]);
    }

    public async Task<ServiceResult<FileDownload>> ExportAsync(Guid callerId, Guid programId, ExportRegistrationsDto dto)
    {
        logger.LogInformation("User {CallerId} exporting the registrations of program {ProgramId}", callerId, programId);
        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return ServiceResult<FileDownload>.Fail(verified.Message!, verified.ErrorCode!, verified.StatusCode);

        var page = await ForProgramAsync(programId);
        if (page is null)
            return ProgramNotFound<FileDownload>(programId);

        // One row past the limit is enough to know there are too many.
        var status = StatusOf(dto.Status);
        var paging = new PaginationSpecification { PageIndex = 1, PageSize = MaxExport + 1 };
        var items = await unitOfWork.Repository<Registration, Guid>()
            .ListAllWithSpecAsync(new RegistrationWithSpecs(page.Id, status, dto.Search, paging));
        if (items.Count > MaxExport)
            return ServiceResult<FileDownload>.Fail(localizer["Certificates.ExportTooLarge", MaxExport], "Registrations.ExportTooLarge");

        // Today's questions in their order, then any that were removed but still have answers.
        var questions = page.Questions.Select(q => (q.Id, Label: Either(q.Label, q.LabelAr)!))
            .Concat(items.SelectMany(x => x.Answers).Where(a => a.Value.Length > 0).Select(a => (Id: a.QuestionId, Label: a.Question)))
            .DistinctBy(q => q.Id).ToList();
        var sheet = new List<string[]>
        {
            (string[])[Label("ReceivedAt"), Label("Name"), Label("Email"), Label("Phone"), .. questions.Select(q => q.Label), Label("Status")],
        };
        sheet.AddRange(items.Select(x => (string[])
        [
            CairoTime.FromUtc(x.CreatedAt).ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture), x.Name, x.Email, x.Phone,
            .. questions.Select(q => x.Answers.FirstOrDefault(a => a.QuestionId == q.Id)?.Value ?? string.Empty),
            Label($"Status.{x.Status}"),
        ]));

        // Scope: every export is recorded in the audit log, with what was exported.
        await unitOfWork.Repository<AuditEntry, Guid>().AddAsync(new AuditEntry
        {
            Action = "Exported",
            Entity = nameof(Registration),
            ActorId = callerId,
            Changes = new()
            {
                ["rows"] = [null, items.Count.ToString()],
                ["filter"] = [null, $"page={page.Slug};status={status};search={dto.Search}"],
            },
        });
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<FileDownload>.Ok(new FileDownload(
            new MemoryStream(ExcelSheet.Write("Registrations", sheet, asTable: true)), ExcelSheet.ContentType, $"{page.Slug}-{Now:yyyyMMdd-HHmm}.xlsx"));

        string Label(string key) => localizer[$"Registrations.{key}"].Value;
    }

    private Task<RegistrationPage?> BySlugAsync(string slug) =>
        unitOfWork.Repository<RegistrationPage, Guid>().GetByIdWithSpecAsync(RegistrationPageWithSpecs.BySlug(slug.Trim().ToLowerInvariant()));

    private Task<RegistrationPage?> ForProgramAsync(Guid programId) =>
        unitOfWork.Repository<RegistrationPage, Guid>().GetByIdWithSpecAsync(RegistrationPageWithSpecs.ForProgram(programId));

    private Task<Registration?> ByIdAsync(Guid id) =>
        unitOfWork.Repository<Registration, Guid>().GetByIdWithSpecAsync(new RegistrationWithSpecs(id));

    private static RegistrationStatus? StatusOf(string? status) =>
        Enum.TryParse<RegistrationStatus>(status, ignoreCase: true, out var parsed) && Enum.IsDefined(parsed) ? parsed : null;

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string TitleOf(TrainingProgram program) => LocalizedText.Pick(program.Title, program.TitleAr);

    // The visitor's language, or the other one when only that was written.
    private static string? Either(string? english, string? arabic) =>
        string.IsNullOrWhiteSpace(english) ? Clean(arabic) : LocalizedText.Pick(english, arabic);

    private async Task<RegistrationPageDetailsDto> ToDetailsAsync(RegistrationPage page, TrainingProgram program) => new()
    {
        ProgramId = page.ProgramId,
        ProgramTitle = TitleOf(program),
        Exists = true,
        Slug = page.Slug,
        Url = urls.Value.SiteLink("register/"),
        IsOpen = page.IsOpen,
        FeeTextAr = page.FeeTextAr,
        FeeText = page.FeeText,
        ReceivesAr = page.ReceivesAr,
        Receives = page.Receives,
        Questions = page.Questions.Select(q => new RegistrationQuestionDto
        {
            Id = q.Id,
            LabelAr = q.LabelAr,
            Label = q.Label,
            Type = q.Type.ToString(),
            Required = q.Required,
            Options = q.Options,
        }).ToList(),
        Counts = CountsOf(page.Id, await unitOfWork.CountRegistrationsAsync()),
    };

    private static RegistrationCountsDto CountsOf(Guid pageId, List<(Guid PageId, RegistrationStatus Status, int Count)> counts)
    {
        int Of(RegistrationStatus status) => counts.Where(c => c.PageId == pageId && c.Status == status).Sum(c => c.Count);
        return new()
        {
            New = Of(RegistrationStatus.New),
            Contacted = Of(RegistrationStatus.Contacted),
            Accepted = Of(RegistrationStatus.Accepted),
            Declined = Of(RegistrationStatus.Declined),
        };
    }

    private static T Fill<T>(T dto, Registration x) where T : RegistrationProfileDto
    {
        dto.Id = x.Id;
        dto.Name = x.Name;
        dto.Email = x.Email;
        dto.Phone = x.Phone;
        dto.Status = x.Status.ToString();
        dto.CreatedAt = x.CreatedAt;
        dto.Answers = x.Answers.Select(a => new RegistrationAnswerDto { QuestionId = a.QuestionId, Question = a.Question, Value = a.Value }).ToList();
        return dto;
    }

    private static RegistrationDetailsDto ToDetails(Registration x) => Fill(new RegistrationDetailsDto
    {
        ProgramId = x.Page!.ProgramId,
        ProgramTitle = x.Page.Program is { } program ? TitleOf(program) : string.Empty,
    }, x);

    private ServiceResult<T> ProgramNotFound<T>(Guid programId)
    {
        logger.LogWarning("No registration page for program {ProgramId}", programId);
        return ServiceResult<T>.NotFound(localizer["Programs.NotFound"], "Programs.NotFound");
    }

    private ServiceResult<RegistrationDetailsDto> NotFound(Guid id)
    {
        logger.LogWarning("Registration {RegistrationId} not found", id);
        return ServiceResult<RegistrationDetailsDto>.NotFound(localizer["Registrations.NotFound"], "Registrations.NotFound");
    }
}
