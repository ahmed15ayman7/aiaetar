using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.CertificateSpecifications;
using Aiaetar.Repository.Specifications.DocumentSpecifications;
using Aiaetar.Repository.Specifications.FacilitySpecifications;
using Aiaetar.Repository.Specifications.FileSpecifications;
using Aiaetar.Repository.Specifications.MagazineSpecifications;
using Aiaetar.Repository.Specifications.PeopleSpecifications;
using Aiaetar.Repository.Specifications.ProgramSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Services.Services.PromotionService.Dtos;

namespace Aiaetar.Services.Services.PromotionService;

// Copies a record from the test database into the live one, keeping its id, so activating it again later overwrites
// the live copy instead of making a second one. A record's parts come along (a programme's modules, a person's roles,
// the files it shows), and so does what it can't exist without in live: a cohort's programme and trainers, when live
// doesn't have them yet. A live record that already holds the same code, ID number or register is never overwritten:
// the copy is refused and nothing is written.
public class PromotionService(
    IUnitOfWork testData,
    [FromKeyedServices(DataEnvironment.Live)] IUnitOfWork live,
    DataEnvironment environment,
    IDistributedCache liveCache,
    IStringLocalizer<SharedResource> localizer,
    ILogger<PromotionService> logger) : IPromotionService
{
    private const string NotFoundCode = "Promotion.NotFound";

    private int _records;

    public Task<ServiceResult<PromotionResultDto>> PromoteProgramAsync(Guid callerId, Guid id) =>
        RunAsync(callerId, nameof(TrainingProgram), id, catalogChanges: true, async () =>
            await testData.Repository<TrainingProgram, Guid>().GetByIdWithSpecAsync(new ProgramWithSpecs(id)) is { } program
                ? await CopyProgramAsync(program)
                : NotFoundCode);

    public Task<ServiceResult<PromotionResultDto>> PromoteCohortAsync(Guid callerId, Guid id) =>
        RunAsync(callerId, nameof(Cohort), id, catalogChanges: true, async () =>
            await testData.Repository<Cohort, Guid>().GetByIdWithSpecAsync(new CohortWithSpecs(id)) is { } cohort
                ? await CopyCohortAsync(cohort)
                : NotFoundCode);

    public Task<ServiceResult<PromotionResultDto>> PromotePersonAsync(Guid callerId, Guid id) =>
        RunAsync(callerId, nameof(Person), id, catalogChanges: false, () => CopyPeopleAsync([id]));

    public Task<ServiceResult<PromotionResultDto>> PromoteFacilityAsync(Guid callerId, Guid id) =>
        RunAsync(callerId, nameof(Facility), id, catalogChanges: false, async () =>
            await testData.Repository<Facility, Guid>().GetByIdWithSpecAsync(new FacilityWithSpecs(id)) is { } facility
                ? await CopyFacilityAsync(facility)
                : NotFoundCode);

    // An issue brings its pages and all its articles (drafts too).
    public Task<ServiceResult<PromotionResultDto>> PromoteIssueAsync(Guid callerId, Guid id) =>
        RunAsync(callerId, nameof(MagazineIssue), id, catalogChanges: false, async () =>
            await testData.Repository<MagazineIssue, Guid>().GetByIdWithSpecAsync(new MagazineIssueWithSpecs(id)) is { } issue
                ? await CopyIssueAsync(issue)
                    ?? await CopyArticlesAsync(await testData.Repository<MagazineArticle, Guid>().ListAllWithSpecAsync(MagazineArticleWithSpecs.AllForIssue(id)))
                : NotFoundCode);

    // An article brings its issue (pages only, not the issue's other articles) when live doesn't have it yet.
    public Task<ServiceResult<PromotionResultDto>> PromoteArticleAsync(Guid callerId, Guid id) =>
        RunAsync(callerId, nameof(MagazineArticle), id, catalogChanges: false, async () =>
            await testData.Repository<MagazineArticle, Guid>().ListAllWithSpecAsync(MagazineArticleWithSpecs.ById(id)) is [var article]
                ? await CopyMissingIssueAsync(article.IssueId) ?? await CopyArticlesAsync([article])
                : NotFoundCode);

    // A certificate or document lands in live data as a draft: no serial, no QR, and it goes through live approval.
    // An approval made in test never counts in live.
    public Task<ServiceResult<PromotionResultDto>> PromoteCertificateAsync(Guid callerId, Guid id) =>
        RunAsync(callerId, nameof(Certificate), id, catalogChanges: false, async () =>
            await testData.Repository<Certificate, Guid>().ListAllWithSpecAsync(new CertificateWithSpecs(id)) is [var certificate]
                ? await CopyCertificateAsync(callerId, certificate)
                : NotFoundCode);

    public Task<ServiceResult<PromotionResultDto>> PromoteDocumentAsync(Guid callerId, Guid id) =>
        RunAsync(callerId, nameof(Document), id, catalogChanges: false, async () =>
            await testData.Repository<Document, Guid>().ListAllWithSpecAsync(new DocumentWithSpecs(id)) is [var document]
                ? await CopyDocumentAsync(callerId, document)
                : NotFoundCode);

    // The copy returns null when it wrote everything, or the code of what stopped it.
    private async Task<ServiceResult<PromotionResultDto>> RunAsync(Guid callerId, string kind, Guid id, bool catalogChanges, Func<Task<string?>> copy)
    {
        if (!environment.IsTest)
            return ServiceResult<PromotionResultDto>.Fail(localizer["Promotion.NotInTest"], "Promotion.NotInTest");

        logger.LogInformation("User {CallerId} activating test {Kind} {Id} in live data", callerId, kind, id);
        string? stopped;
        await live.BeginTransactionAsync();
        try
        {
            stopped = await copy();
            if (stopped is null)
            {
                await live.SaveChangesAsync();
                await live.CommitAsync();
            }
            else
            {
                await live.RollbackAsync();
            }
        }
        catch
        {
            await live.RollbackAsync();
            throw;
        }

        if (stopped is not null)
        {
            logger.LogWarning("Activating test {Kind} {Id} stopped: {Reason}", kind, id, stopped);
            return stopped == NotFoundCode
                ? ServiceResult<PromotionResultDto>.NotFound(localizer[stopped], stopped)
                : ServiceResult<PromotionResultDto>.Conflict(localizer[stopped], stopped);
        }

        if (catalogChanges)
            await ProgramService.ProgramService.InvalidatePublicCatalogAsync(liveCache);
        return ServiceResult<PromotionResultDto>.Ok(new PromotionResultDto { Records = _records }, localizer["Promotion.Done"]);
    }

    private async Task<string?> CopyProgramAsync(TrainingProgram program)
    {
        var sameCode = await live.Repository<TrainingProgram, Guid>().ListAllWithSpecAsync(ProgramWithSpecs.ByCode(program.Code));
        if (sameCode.Any(p => p.Id != program.Id))
            return "Promotion.CodeTaken";

        await CopyFilesAsync(program.CoverFileId);
        await live.CopyInAsync([program]);
        await live.SaveChangesAsync();
        await live.DeleteChildrenAsync<ProgramModule>(nameof(ProgramModule.ProgramId), [program.Id]);
        await live.CopyInAsync(program.Modules.ToList());
        _records++;
        return null;
    }

    private async Task<string?> CopyCohortAsync(Cohort cohort)
    {
        var sameCode = await live.Repository<Cohort, Guid>().ListAllWithSpecAsync(CohortWithSpecs.ByCode(cohort.Code));
        if (sameCode.Any(c => c.Id != cohort.Id))
            return "Promotion.CodeTaken";

        if (!await live.Repository<TrainingProgram, Guid>().ExistsAsync(cohort.ProgramId))
        {
            var program = await testData.Repository<TrainingProgram, Guid>().GetByIdWithSpecAsync(new ProgramWithSpecs(cohort.ProgramId));
            if ((program is null ? NotFoundCode : await CopyProgramAsync(program)) is { } stopped)
                return stopped;
        }

        var trainerIds = cohort.Trainers.Select(t => t.PersonId).Distinct().ToList();
        var inLive = trainerIds.Count == 0 ? [] : (await live.Repository<Person, Guid>().ListAllWithSpecAsync(PersonWithSpecs.ByIds(trainerIds)))
            .Select(p => p.Id).ToHashSet();
        if (trainerIds.Where(id => !inLive.Contains(id)).ToList() is { Count: > 0 } missing && await CopyPeopleAsync(missing) is { } refused)
            return refused;

        if (await CopyMissingHolderAsync(null, cohort.FacilityId) is { } noFacility)
            return noFacility;

        await CopyFilesAsync(cohort.ContractReceiptFileId);
        await live.CopyInAsync([cohort]);
        await live.SaveChangesAsync();
        await live.DeleteChildrenAsync<CohortTrainer>(nameof(CohortTrainer.CohortId), [cohort.Id]);
        await live.CopyInAsync(cohort.Trainers.ToList());
        _records++;
        return null;
    }

    private async Task<string?> CopyPeopleAsync(IReadOnlyCollection<Guid> ids)
    {
        var people = await testData.Repository<Person, Guid>().ListAllWithSpecAsync(PersonWithSpecs.ByIdsWithRoles(ids));
        if (people.Count != ids.Count)
            return NotFoundCode;

        var sameId = await live.Repository<Person, Guid>().ListAllWithSpecAsync(
            PersonWithSpecs.ByIdNumberHashes(people.Select(p => p.IdNumberHash).ToList()));
        if (sameId.Any(p => !ids.Contains(p.Id)))
            return "Promotion.PersonTaken";

        await CopyFilesAsync(people.Select(p => p.PhotoFileId).ToArray());
        await live.CopyInAsync(people);
        await live.SaveChangesAsync();
        await live.DeleteChildrenAsync<PersonRole>(nameof(PersonRole.PersonId), ids);
        await live.CopyInAsync(people.SelectMany(p => p.Roles).ToList());
        _records += people.Count;
        return null;
    }

    private async Task<string?> CopyFacilityAsync(Facility facility)
    {
        if (facility.CommercialRegister is { } register
            && (await live.Repository<Facility, Guid>().ListAllWithSpecAsync(FacilityWithSpecs.ByCommercialRegister(register))).Any(f => f.Id != facility.Id))
            return "Promotion.RegisterTaken";

        if (facility.HoldingId is { } holdingId && !await live.Repository<Holding, Guid>().ExistsAsync(holdingId))
        {
            var holding = (await testData.Repository<Holding, Guid>().GetByIdAsync(holdingId))!;
            await CopyFilesAsync(holding.LogoFileId);
            await live.CopyInAsync([holding]);
        }

        await CopyFilesAsync(facility.LogoFileId);
        await live.CopyInAsync([facility]);
        _records++;
        return null;
    }

    // The bytes are in the storage both databases share; the live database needs the file's row to serve them.
    private async Task CopyFilesAsync(params Guid?[] fileIds)
    {
        var ids = fileIds.OfType<Guid>().Distinct().ToList();
        if (ids.Count == 0)
            return;
        var files = await testData.Repository<StoredFile, Guid>().ListAllWithSpecAsync(StoredFileWithSpecs.ByIds(ids));
        await live.CopyInAsync(files);
    }

    private async Task<string?> CopyIssueAsync(MagazineIssue issue)
    {
        if ((await live.Repository<MagazineIssue, Guid>().ListAllWithSpecAsync(
                MagazineIssueWithSpecs.Clashing(issue.Id, issue.Number, issue.Year, issue.Month))).Count > 0)
            return "Promotion.IssueTaken";

        await CopyFilesAsync([issue.CoverFileId, issue.PdfFileId, .. issue.Pages.SelectMany(p => new[] { p.ImageFileId, p.LargeImageFileId })]);
        await live.CopyInAsync([issue]);
        await live.SaveChangesAsync();
        await live.DeleteChildrenAsync<MagazineIssuePage>(nameof(MagazineIssuePage.IssueId), [issue.Id]);
        await live.CopyInAsync(issue.Pages.ToList());
        await live.SaveChangesAsync();
        _records++;
        return null;
    }

    private async Task<string?> CopyMissingIssueAsync(Guid? issueId)
    {
        if (issueId is not { } id || await live.Repository<MagazineIssue, Guid>().ExistsAsync(id))
            return null;
        return await testData.Repository<MagazineIssue, Guid>().GetByIdWithSpecAsync(new MagazineIssueWithSpecs(id)) is { } issue
            ? await CopyIssueAsync(issue)
            : NotFoundCode;
    }

    // The articles come from a no-tracking query, so pointing one at a live category below changes nothing in test.
    private async Task<string?> CopyArticlesAsync(IReadOnlyList<MagazineArticle> articles)
    {
        if (articles.Count == 0)
            return null;

        var ids = articles.Select(a => a.Id).ToHashSet();
        var sameSlug = await live.Repository<MagazineArticle, Guid>().ListAllWithSpecAsync(
            MagazineArticleWithSpecs.BySlugs(articles.Select(a => a.Slug.ToLowerInvariant()).Distinct().ToList()));
        if (sameSlug.Any(a => !ids.Contains(a.Id)))
            return "Promotion.SlugTaken";

        // A live category with the same slug is the same category: the article joins it instead of bringing a copy.
        var categories = articles.Select(a => a.Category).OfType<MagazineCategory>().DistinctBy(c => c.Id).ToList();
        if (categories.Count > 0)
        {
            var liveBySlug = (await live.Repository<MagazineCategory, Guid>().ListAllWithSpecAsync(
                    MagazineCategoryWithSpecs.BySlugs(categories.Select(c => c.Slug.ToLowerInvariant()).Distinct().ToList())))
                .DistinctBy(c => c.Slug.ToLowerInvariant())
                .ToDictionary(c => c.Slug.ToLowerInvariant());
            await live.CopyInAsync(categories.Where(c => !liveBySlug.ContainsKey(c.Slug.ToLowerInvariant())).ToList());
            await live.SaveChangesAsync();
            foreach (var article in articles)
                if (article.Category is { } category && liveBySlug.TryGetValue(category.Slug.ToLowerInvariant(), out var same))
                    article.CategoryId = same.Id;
        }

        await CopyFilesAsync(articles.Select(a => a.ImageFileId).ToArray());
        await live.CopyInAsync(articles.ToList());
        _records += articles.Count;
        return null;
    }

    private async Task<string?> CopyCertificateAsync(Guid callerId, Certificate certificate)
    {
        var existing = await live.Repository<Certificate, Guid>().ListAllWithSpecAsync(new CertificateWithSpecs(certificate.Id));
        if (existing.Any(c => c.Status != CertificateStatus.Draft))
            return "Promotion.AlreadyIssued";

        // Each database made its own template rows, so the template is matched by its code.
        if (await live.Repository<CertificateTemplate, Guid>().GetByIdWithSpecAsync(new CertificateTemplateWithSpecs(certificate.Template!.TypeCode)) is not { } template)
            return "Promotion.TemplateMissing";

        if (await CopyMissingHolderAsync(certificate.PersonId, certificate.FacilityId) is { } stopped)
            return stopped;

        // Registrations stay in test: the draft takes the holder's registration in the same cohort in live, with its
        // payment confirmed, the same rule a draft made in live follows.
        Guid? enrollmentId = null;
        if (certificate.Enrollment is { } testEnrollment
            && (await live.Repository<Enrollment, Guid>().ListAllWithSpecAsync(EnrollmentWithSpecs.ForCohortAndPerson(testEnrollment.CohortId, testEnrollment.PersonId)))
                .FirstOrDefault(e => e.EligibleForCertificate()) is { } liveEnrollment)
            enrollmentId = liveEnrollment.Id;
        if (template.RequiresEnrollment && enrollmentId is null)
            return "Promotion.EnrollmentMissing";
        if (enrollmentId is { } linked
            && (await live.Repository<Certificate, Guid>().ListAllWithSpecAsync(CertificateWithSpecs.ForEnrollmentAndTemplate(linked, template.Id))).Any(c => c.Id != certificate.Id))
            return "Promotion.CertificateExists";

        var latest = certificate.Versions.MaxBy(v => v.Number)!;
        var now = DateTime.UtcNow;
        var draft = new Certificate
        {
            Id = certificate.Id,
            TemplateId = template.Id,
            PersonId = certificate.PersonId,
            FacilityId = certificate.FacilityId,
            EnrollmentId = enrollmentId,
            // Its own code, kept when it is activated again. The ready files stay in test: they carry the test QR.
            VerifyCode = existing.FirstOrDefault()?.VerifyCode ?? CertificateService.CertificateService.NewVerifyCode(),
            CreatedById = callerId,
            CreatedAt = now,
            UpdatedAt = now,
        };
        var version = new CertificateVersion
        {
            CertificateId = certificate.Id,
            Number = 1,
            HolderName = latest.HolderName,
            HolderNameAr = latest.HolderNameAr,
            ProgramTitle = latest.ProgramTitle,
            ProgramTitleAr = latest.ProgramTitleAr,
            Hours = latest.Hours,
            StartDate = latest.StartDate,
            EndDate = latest.EndDate,
            Fields = latest.Fields,
            Warnings = latest.Warnings,
            EligibilityConfirmed = latest.EligibilityConfirmed,
            PreparedById = callerId,
            PreparedAt = now,
            CreatedAt = now,
            UpdatedAt = now,
        };
        var drafted = new CertificateEvent
        {
            CertificateId = certificate.Id,
            Type = CertificateEventType.Drafted,
            VersionNumber = 1,
            ActorId = callerId,
            Note = "Activated from the test environment as a draft.",
            At = now,
            CreatedAt = now,
            UpdatedAt = now,
        };

        await live.CopyInAsync([draft]);
        await live.SaveChangesAsync();
        // A live draft activated before is replaced; its history stays and gains this entry.
        await live.DeleteChildrenAsync<CertificateVersion>(nameof(CertificateVersion.CertificateId), [certificate.Id]);
        await live.CopyInAsync([version]);
        await live.CopyInAsync([drafted]);
        _records++;
        return null;
    }

    // The entity is from a no-tracking query: clearing what approval set changes nothing in test.
    private async Task<string?> CopyDocumentAsync(Guid callerId, Document document)
    {
        var existing = await live.Repository<Document, Guid>().ListAllWithSpecAsync(new DocumentWithSpecs(document.Id));
        if (existing.Any(d => d.Status != DocumentStatus.Draft))
            return "Promotion.AlreadyIssued";

        if (await CopyMissingHolderAsync(document.HolderPersonId, document.HolderFacilityId) is { } stopped)
            return stopped;

        // A transcript is made from a completed registration: it takes the holder's one in the same cohort in live.
        if (document.EnrollmentId is { } testEnrollmentId)
        {
            var testEnrollment = await testData.Repository<Enrollment, Guid>().GetByIdAsync(testEnrollmentId);
            var liveEnrollment = testEnrollment is null ? null
                : (await live.Repository<Enrollment, Guid>().ListAllWithSpecAsync(EnrollmentWithSpecs.ForCohortAndPerson(testEnrollment.CohortId, testEnrollment.PersonId)))
                    .FirstOrDefault(e => e.CompletedAt is not null);
            if (liveEnrollment is null)
                return "Promotion.EnrollmentMissing";
            document.EnrollmentId = liveEnrollment.Id;
        }

        var now = DateTime.UtcNow;
        document.Number = null;
        document.VerifyCode = null;
        document.Status = DocumentStatus.Draft;
        document.IssuedAt = null;
        // Another body's certificate brings its own end date.
        document.ExpiresAt = document.Kind == DocumentKind.ExternalCertificate ? document.ExpiresAt : null;
        document.WithdrawalReason = null;
        document.WithdrawnAt = null;
        document.DeletedAt = null;
        document.CreatedById = callerId;
        document.CreatedAt = now;
        document.UpdatedAt = now;
        document.RowVersion = Guid.NewGuid().ToByteArray();

        await CopyFilesAsync(document.SourceFileId, document.SourceFileArId);
        await live.CopyInAsync([document]);
        _records++;
        return null;
    }

    // A certificate or document needs its holder in live data: copied over when live doesn't have them yet.
    private async Task<string?> CopyMissingHolderAsync(Guid? personId, Guid? facilityId)
    {
        if (personId is { } pid && !await live.Repository<Person, Guid>().ExistsAsync(pid))
            return await CopyPeopleAsync([pid]);
        if (facilityId is { } fid && !await live.Repository<Facility, Guid>().ExistsAsync(fid))
            return await testData.Repository<Facility, Guid>().GetByIdWithSpecAsync(new FacilityWithSpecs(fid)) is { } facility
                ? await CopyFacilityAsync(facility)
                : NotFoundCode;
        return null;
    }
}
