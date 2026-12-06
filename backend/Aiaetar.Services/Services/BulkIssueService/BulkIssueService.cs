using System.Globalization;

using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Auditing;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Data.Security;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.CertificateSpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Repository.Specifications.PeopleSpecifications;
using Aiaetar.Repository.Specifications.ProgramSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.BulkIssueService.Dtos;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.CertificateService.Dtos;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.PeopleService;
using Aiaetar.Services.Services.PeopleService.Dtos;
using Aiaetar.Services.Services.PeopleService.Rules;
using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Services.Services.ProgramService.Dtos;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Validators;

namespace Aiaetar.Services.Services.BulkIssueService;

public class BulkIssueService(
    IUnitOfWork unitOfWork,
    IFileService fileService,
    IFieldEncryptor encryptor,
    IBulkIssueProgress progress,
    IInAppNotificationService inApp,
    IServiceScopeFactory scopeFactory,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<BulkIssueService> logger) : IBulkIssueService
{
    public const long MaxFileBytes = 2 * 1024 * 1024;
    public const int MaxRows = 500;
    public const string NameDiffersWarning = "Certificates.Warning.NameDiffersFromFile";
    private const string XlsxType = ExcelSheet.ContentType;

    // The template's columns, matched by position; the header names both languages so one file serves everyone.
    public static readonly string[] Headers =
    [
        "Full name (English) / الاسم بالإنجليزية",
        "Full name (Arabic) / الاسم بالعربية",
        "ID type (NationalId or Passport) / نوع الهوية",
        "ID number / رقم الهوية",
        "Nationality (EG) / الجنسية",
        "Mobile / الموبايل",
        "Email / البريد الإلكتروني",
    ];

    // Validator property → column, for "Mobile: ..." style row messages.
    private static readonly Dictionary<string, int> ColumnOf = new(StringComparer.OrdinalIgnoreCase)
    {
        ["fullName"] = 0, ["fullNameAr"] = 1, ["idDocumentType"] = 2, ["idNumber"] = 3, ["nationality"] = 4, ["phone"] = 5, ["email"] = 6,
    };

    // A job whose last row finished longer ago than this was interrupted (a restart): another run picks it up.
    private static readonly TimeSpan StaleAfter = TimeSpan.FromMinutes(10);

    private static readonly CultureInfo English = CultureInfo.GetCultureInfo("en");
    private static readonly CultureInfo Arabic = CultureInfo.GetCultureInfo("ar");

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public ServiceResult<FileDownload> GetTemplate() =>
        ServiceResult<FileDownload>.Ok(new FileDownload(new MemoryStream(ExcelSheet.Write("Trainees", [Headers])), XlsxType, "bulk-issue-template.xlsx"));

    public async Task<ServiceResult<BulkIssueJobDetailsDto>> PreviewAsync(Guid callerId, CreateBulkIssueDto dto, Stream content, string? fileName)
    {
        logger.LogInformation("User {CallerId} uploading a bulk issue for cohort {CohortId}", callerId, dto.CohortId);
        using var buffer = new MemoryStream();
        await content.CopyToAsync(buffer);
        if (buffer.Length > MaxFileBytes)
            return Fail(localizer["BulkIssue.FileTooLarge", MaxFileBytes / 1024 / 1024], "BulkIssue.FileTooLarge", 413);

        buffer.Position = 0;
        var sheet = ExcelSheet.Read(buffer, Headers.Length);
        if (sheet is null)
            return Fail(localizer["BulkIssue.NotExcel"], "BulkIssue.NotExcel", 415);
        if (sheet.Count == 0 || !sheet[0].Cells.Select(Compact).SequenceEqual(Headers.Select(Compact)))
            return Fail(localizer["BulkIssue.WrongColumns"], "BulkIssue.WrongColumns");

        var lines = DataRows(sheet);
        if (lines.Count == 0)
            return Fail(localizer["BulkIssue.Empty"], "BulkIssue.Empty");
        if (lines.Count > MaxRows)
            return Fail(localizer["BulkIssue.TooManyRows", MaxRows], "BulkIssue.TooManyRows");

        var template = await unitOfWork.Repository<CertificateTemplate, Guid>()
            .GetByIdWithSpecAsync(new CertificateTemplateWithSpecs(dto.TemplateCode.Trim().ToUpperInvariant()));
        if (template is null || !template.IsActive)
            return Fail(localizer["Certificates.TemplateUnavailable"], "Certificates.TemplateUnavailable");
        if (template.HolderKind == TemplateHolderKind.Facility)
            return Fail(localizer["Certificates.FacilityHoldersLater"], "Certificates.FacilityHoldersLater");
        if (FieldErrors(template, dto.Fields) is { } fieldErrors)
            return ServiceResult<BulkIssueJobDetailsDto>.ValidationError(fieldErrors, localizer[ErrorCodes.ValidationFailed]);

        var cohort = await unitOfWork.Repository<Cohort, Guid>().GetByIdWithSpecAsync(new CohortWithSpecs(dto.CohortId));
        if (cohort is null)
            return Fail(localizer["Cohorts.NotFound"], "Cohorts.NotFound", 404);

        var now = Now;
        var job = new BulkIssueJob
        {
            CohortId = cohort.Id,
            TemplateId = template.Id,
            Fields = dto.Fields,
            TotalRows = lines.Count,
            CreatedById = callerId,
            CreatedAt = now,
            UpdatedAt = now,
        };
        job.Rows = await CheckRowsAsync(cohort, template, lines, now);

        var file = await fileService.StageGeneratedAsync(FileBucket.Imports, $"bulk-issues/{job.Id:N}.xlsx", buffer.ToArray(), XlsxType,
            string.IsNullOrWhiteSpace(fileName) ? "bulk-issue.xlsx" : Path.GetFileName(fileName));
        job.FileId = file.Id;
        await unitOfWork.Repository<BulkIssueJob, Guid>().AddAsync(job);
        await unitOfWork.SaveChangesAsync(); // the stored file row and the job commit together

        job.Cohort = cohort;
        job.Template = template;
        logger.LogInformation("Bulk issue {JobId}: {Total} rows, {Issuable} issuable", job.Id, job.TotalRows, job.Rows.Count(IsIssuable));
        return ServiceResult<BulkIssueJobDetailsDto>.Created(ToDetailsDto(job), localizer["BulkIssue.Previewed"]);
    }

    public async Task<ServiceResult<PaginatedResultDto<BulkIssueJobProfileDto>>> GetAllAsync(int pageIndex, int pageSize)
    {
        var repo = unitOfWork.Repository<BulkIssueJob, Guid>();
        var paging = new PaginationSpecification { PageIndex = pageIndex, PageSize = pageSize };
        var jobs = await repo.ListAllWithSpecAsync(new BulkIssueJobWithSpecs(paging));
        var total = await repo.CountAsync();
        var items = jobs.Select(j => ToProfileDto(j, new BulkIssueJobProfileDto())).ToList();
        return ServiceResult<PaginatedResultDto<BulkIssueJobProfileDto>>.Ok(new PaginatedResultDto<BulkIssueJobProfileDto>(items, paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<BulkIssueJobDetailsDto>> GetDetailsAsync(Guid id) =>
        await LoadAsync(id) is { } job ? ServiceResult<BulkIssueJobDetailsDto>.Ok(ToDetailsDto(job)) : NotFound(id);

    public async Task<ServiceResult<BulkIssueJobDetailsDto>> ConfirmAsync(Guid callerId, Guid id, ConfirmBulkIssueDto dto)
    {
        logger.LogInformation("User {CallerId} confirming bulk issue {JobId}", callerId, id);
        var job = await LoadAsync(id);
        if (job is null)
            return NotFound(id);

        if (job.Status != BulkIssueStatus.Validated)
            return Fail(localizer["BulkIssue.AlreadyConfirmed"], "BulkIssue.AlreadyConfirmed", 409);
        if (!job.Rows.Any(IsIssuable))
            return Fail(localizer["BulkIssue.NothingToIssue"], "BulkIssue.NothingToIssue");

        var now = Now;
        job.Status = BulkIssueStatus.Queued;
        job.ConfirmedById = callerId;
        job.ConfirmedAt = now;
        job.UpdatedAt = now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<BulkIssueJobDetailsDto>.Ok(ToDetailsDto(job), localizer["BulkIssue.Queued"]);
    }

    public async Task<ServiceResult<FileDownload>> GetErrorReportAsync(Guid id)
    {
        var job = await LoadAsync(id);
        if (job is null)
            return ServiceResult<FileDownload>.NotFound(localizer["BulkIssue.NotFound"], "BulkIssue.NotFound");

        List<string[]> rows = [[localizer["BulkIssue.Report.Row"], Headers[0], Headers[1], Headers[3], localizer["BulkIssue.Report.Status"], localizer["BulkIssue.Report.Problems"]]];
        rows.AddRange(job.Rows
            .Where(r => r.Status is BulkIssueRowStatus.Invalid or BulkIssueRowStatus.Failed)
            .OrderBy(r => r.RowNumber)
            .Select(r => new[]
            {
                r.RowNumber.ToString(CultureInfo.InvariantCulture), r.FullName ?? string.Empty, r.FullNameAr ?? string.Empty,
                r.IdNumberMasked ?? string.Empty, r.Status.ToString(), string.Join(" | ", ProblemsFor(r)),
            }));
        return ServiceResult<FileDownload>.Ok(new FileDownload(new MemoryStream(ExcelSheet.Write("Errors", rows)), XlsxType, $"bulk-issue-errors-{job.Id:N}.xlsx"));
    }

    public async Task<int> RunQueuedAsync(CancellationToken cancellationToken = default)
    {
        var staleBefore = Now - StaleAfter;
        var queued = await unitOfWork.Repository<BulkIssueJob, Guid>().ListAllWithSpecAsync(BulkIssueJobWithSpecs.Runnable(staleBefore));
        var ran = 0;
        foreach (var queuedJob in queued)
        {
            // Claimed atomically, so two app instances never run the same upload.
            if (!await unitOfWork.TryClaimBulkIssueAsync(queuedJob.Id, Now, staleBefore, cancellationToken))
                continue;

            await RunAsync(queuedJob.Id, cancellationToken);
            ran++;
        }

        return ran;
    }

    // Resumable: each row's outcome commits with its certificate, so a run interrupted by a restart picks up at the
    // first row still Ready or Warning, and the counters are recounted from the rows.
    private async Task RunAsync(Guid jobId, CancellationToken cancellationToken)
    {
        var job = (await LoadAsync(jobId))!;
        logger.LogInformation("Running bulk issue {JobId}", jobId);
        var download = await fileService.OpenTrustedAsync(job.FileId);
        Dictionary<int, string[]> cells = [];
        if (download is not null)
            await using (download.Content)
            {
                using var buffer = new MemoryStream();
                await download.Content.CopyToAsync(buffer, cancellationToken);
                buffer.Position = 0;
                cells = ExcelSheet.Read(buffer, Headers.Length)?.ToDictionary(r => r.RowNumber, r => r.Cells) ?? [];
            }

        foreach (var row in job.Rows.Where(IsIssuable).OrderBy(r => r.RowNumber).ToList())
        {
            cancellationToken.ThrowIfCancellationRequested();
            RowOutcome outcome;
            if (!cells.TryGetValue(row.RowNumber, out var line))
                outcome = new(BulkIssueRowStatus.Failed, [Text("BulkIssue.FileUnavailable")], null, null);
            else
            {
                try
                {
                    outcome = await IssueRowAsync(job, row.Id, ToPersonDto(line), cancellationToken);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    // Scope: one failed row never stops the rest of the upload. Logged here, recorded on the row.
                    logger.LogError(ex, "Bulk issue {JobId} row {RowNumber} failed", jobId, row.RowNumber);
                    outcome = new(BulkIssueRowStatus.Failed, [Text("BulkIssue.RowError")], null, null);
                }
            }

            Apply(row, outcome, Now);
            Recount(job);
            await unitOfWork.SaveChangesAsync(); // progress is visible to GET {id} row by row
            await progress.ReportAsync(ToProfileDto(job, new BulkIssueJobProfileDto()), cancellationToken);
        }

        Recount(job);
        job.Status = BulkIssueStatus.Completed;
        job.CompletedAt = job.UpdatedAt = Now;
        // Whoever confirmed the upload hears that it finished (scope: "انتهاء الإصدار الجماعي").
        await inApp.QueueAsync(InAppNotificationEvents.BulkIssueFinished(job, job.ConfirmedById ?? job.CreatedById));
        await unitOfWork.SaveChangesAsync();
        await inApp.PublishAsync();
        await progress.ReportAsync(ToProfileDto(job, new BulkIssueJobProfileDto()), cancellationToken);
        logger.LogInformation("Bulk issue {JobId} done: {Succeeded} issued, {Failed} failed", jobId, job.SucceededRows, job.FailedRows);

        void Recount(BulkIssueJob j)
        {
            j.SucceededRows = j.Rows.Count(r => r.Status == BulkIssueRowStatus.Succeeded);
            j.FailedRows = j.Rows.Count(r => r.Status == BulkIssueRowStatus.Failed);
            j.ProcessedRows = j.SucceededRows + j.FailedRows;
            j.UpdatedAt = Now;
        }
    }

    // One row, in its own scope and transaction, through the same services a person would use: register the person
    // (or reuse them), register them in the cohort (or reuse that), draft, and send for approval. The row's own
    // outcome commits in the same transaction. All or nothing.
    private async Task<RowOutcome> IssueRowAsync(BulkIssueJob job, Guid rowId, CreatePersonDto personDto, CancellationToken cancellationToken)
    {
        await using var scope = scopeFactory.CreateAsyncScope();
        var services = scope.ServiceProvider;
        var actor = services.GetRequiredService<BackgroundAuditActor>();
        actor.ActorId = job.ConfirmedById;
        actor.OperationId = $"bulk-issue:{job.Id}";

        var callerId = job.ConfirmedById!.Value;
        var rowUnitOfWork = services.GetRequiredService<IUnitOfWork>();
        var certificates = services.GetRequiredService<ICertificateService>();
        await using var transaction = await rowUnitOfWork.BeginTransactionAsync(cancellationToken);
        try
        {
            var person = await services.GetRequiredService<IPeopleService>().CreateAsync(callerId, personDto);
            if ((!person.Success && person.ErrorCode != "People.DuplicateIdNumber") || person.Data is null)
                return await FailedAsync(person, null);

            var enrollment = await services.GetRequiredService<IEnrollmentService>()
                .RegisterAsync(callerId, job.CohortId, new CreateEnrollmentDto { PersonId = person.Data.Id });
            if ((!enrollment.Success && enrollment.ErrorCode != "Enrollments.AlreadyRegistered") || enrollment.Data is null)
                return await FailedAsync(enrollment, person.Data.Id);

            var draft = await certificates.CreateDraftAsync(callerId, new CreateCertificateDraftDto
            {
                TemplateCode = job.Template!.TypeCode,
                PersonId = person.Data.Id,
                EnrollmentId = enrollment.Data.Id,
                Fields = job.Fields,
                EligibilityConfirmed = true,
            });
            if (!draft.Success || draft.Data is null)
                return await FailedAsync(draft, person.Data.Id);

            // The certificate carries the registry's name, not the file's: when they differ the approver must look.
            var warned = NameDiffers(person.Data.FullName, person.Data.FullNameAr, personDto);
            if (warned)
            {
                var certificate = (await rowUnitOfWork.Repository<Certificate, Guid>().GetByIdWithSpecAsync(new CertificateWithSpecs(draft.Data.Id)))!;
                var version = certificate.Latest();
                version.Warnings = [.. version.Warnings, NameDiffersWarning];
            }

            var submitted = await certificates.SubmitAsync(callerId, draft.Data.Id);
            if (!submitted.Success)
                return await FailedAsync(submitted, person.Data.Id);

            RowOutcome outcome = new(BulkIssueRowStatus.Succeeded, warned ? [Text(NameDiffersWarning)] : [], person.Data.Id, draft.Data.Id);
            Apply((await rowUnitOfWork.Repository<BulkIssueRow, Guid>().GetByIdAsync(rowId))!, outcome, Now);
            await rowUnitOfWork.SaveChangesAsync();
            await rowUnitOfWork.CommitAsync(cancellationToken);
            return outcome;
        }
        catch
        {
            await rowUnitOfWork.RollbackAsync(CancellationToken.None);
            throw;
        }

        async Task<RowOutcome> FailedAsync<T>(ServiceResult<T> result, Guid? personId)
        {
            await rowUnitOfWork.RollbackAsync(CancellationToken.None);
            // The error code is the message's resource key (backend rule 10), so the row can say it in both languages.
            var problem = result.ErrorCode is { } code && !localizer[code].ResourceNotFound
                ? Text(code)
                : (result.Message ?? string.Empty, result.Message ?? string.Empty);
            return new(BulkIssueRowStatus.Failed, [problem], personId, null);
        }
    }

    // Each row checked on its own, then against the registry in three batched queries (no per-row round trips).
    private async Task<List<BulkIssueRow>> CheckRowsAsync(Cohort cohort, CertificateTemplate template, List<(int RowNumber, string[] Cells)> lines, DateTime now)
    {
        // The validator's messages are fixed when it is built, so one is built per language.
        var validators = (En: InCulture(English, () => new CreatePersonDtoValidator(localizer, timeProvider)),
            Ar: InCulture(Arabic, () => new CreatePersonDtoValidator(localizer, timeProvider)));
        var checkedRows = new List<(BulkIssueRow Row, CreatePersonDto Person, string? Hash)>();
        var seen = new HashSet<string>();
        foreach (var (rowNumber, cells) in lines)
        {
            var person = ToPersonDto(cells);
            var row = new BulkIssueRow
            {
                RowNumber = rowNumber,
                FullName = Limit(person.FullName),
                FullNameAr = Limit(person.FullNameAr),
                Status = BulkIssueRowStatus.Ready,
                CreatedAt = now,
                UpdatedAt = now,
            };

            var english = await validators.En.ValidateAsync(person);
            string? hash = null;
            if (!english.IsValid)
            {
                var arabic = await validators.Ar.ValidateAsync(person);
                Invalid(row, english.Errors.Zip(arabic.Errors, (en, ar) =>
                    ($"{ColumnName(en.PropertyName, 0)}: {en.ErrorMessage}", $"{ColumnName(ar.PropertyName, 1)}: {ar.ErrorMessage}")));
            }
            else
            {
                var type = Enum.Parse<IdDocumentType>(person.IdDocumentType, ignoreCase: true);
                var idNumber = PersonalDataRules.NormalizeIdNumber(type, person.IdNumber);
                row.IdNumberMasked = PersonalDataRules.MaskIdNumber(idNumber);
                hash = encryptor.Hash(PersonalDataRules.IdHashInput(type, idNumber));
                if (!seen.Add(hash))
                    Invalid(row, [Text("BulkIssue.DuplicateInFile")]);
            }

            checkedRows.Add((row, person, hash));
        }

        var hashes = checkedRows.Where(c => c.Row.Status == BulkIssueRowStatus.Ready).Select(c => c.Hash!).ToList();
        var people = hashes.Count == 0
            ? []
            : (await unitOfWork.Repository<Person, Guid>().ListAllWithSpecAsync(PersonWithSpecs.ByIdNumberHashes(hashes))).ToDictionary(p => p.IdNumberHash);
        var enrollments = (await unitOfWork.Repository<Enrollment, Guid>().ListAllWithSpecAsync(EnrollmentWithSpecs.AllInCohort(cohort.Id)))
            .ToDictionary(e => e.PersonId);
        var certified = enrollments.Count == 0
            ? []
            : (await unitOfWork.Repository<Certificate, Guid>().ListAllWithSpecAsync(CertificateWithSpecs.ForEnrollmentsAndTemplate(enrollments.Values.Select(e => e.Id).ToList(), template.Id)))
                .Select(c => c.EnrollmentId!.Value).ToHashSet();

        var closed = cohort.Status is CohortStatus.Completed or CohortStatus.Cancelled;
        var paidByContract = cohort.Type == CohortType.Contract && cohort.ContractPaid;
        var seatsLeft = cohort.Capacity - enrollments.Values.Count(e => e.Status != EnrollmentStatus.Withdrawn);
        foreach (var (row, dto, hash) in checkedRows.Where(c => c.Row.Status == BulkIssueRowStatus.Ready))
        {
            var person = people.GetValueOrDefault(hash!);
            row.PersonId = person?.Id;
            if (person?.DeletedAt is not null)
            {
                Invalid(row, [Text("BulkIssue.PersonDeleted")]);
                continue;
            }

            if (person is not null && enrollments.TryGetValue(person.Id, out var enrollment))
            {
                if (certified.Contains(enrollment.Id))
                    Invalid(row, [Text("Certificates.AlreadyExists")]);
                else if (!enrollment.EligibleForCertificate())
                    Invalid(row, [Text("Certificates.PaymentNotConfirmed")]);
            }
            else if (closed)
                Invalid(row, [Text("Enrollments.CohortClosed")]);
            else if (!paidByContract)
                // Only a paid contract cohort confirms payment on registration; anyone else needs a confirmed payment first.
                Invalid(row, [Text("Certificates.PaymentNotConfirmed")]);
            else if (seatsLeft is not null && seatsLeft-- <= 0)
                Invalid(row, [Text("Enrollments.CohortFull")]);

            if (row.Status == BulkIssueRowStatus.Ready && person is not null && NameDiffers(person.FullName, person.FullNameAr, dto))
            {
                row.Status = BulkIssueRowStatus.Warning;
                var (en, ar) = Text(NameDiffersWarning);
                (row.Problems, row.ProblemsAr) = ([en], [ar]);
            }
        }

        return checkedRows.Select(c => c.Row).ToList();
    }

    private static List<(int RowNumber, string[] Cells)> DataRows(List<(int RowNumber, string[] Cells)> sheet) =>
        sheet.Skip(1).Where(r => r.Cells.Any(c => c.Length > 0)).ToList();

    private static CreatePersonDto ToPersonDto(string[] cells)
    {
        var type = cells[2].Trim().ToLowerInvariant() switch
        {
            "" or "nationalid" or "national id" or "رقم قومي" or "الرقم القومي" or "بطاقة" => nameof(IdDocumentType.NationalId),
            "passport" or "جواز" or "جواز سفر" => nameof(IdDocumentType.Passport),
            var other => other,
        };
        // A mobile typed as a number loses its leading zero (1012345678).
        var phone = cells[5].Length == 10 && cells[5].StartsWith('1') && cells[5].All(char.IsAsciiDigit) ? "0" + cells[5] : cells[5];
        var nationality = cells[4].Length == 0 && type == nameof(IdDocumentType.NationalId) ? "EG" : cells[4].ToUpperInvariant();
        return new CreatePersonDto
        {
            FullName = cells[0],
            FullNameAr = cells[1].Length == 0 ? null : cells[1],
            IdDocumentType = type,
            IdNumber = cells[3],
            Nationality = nationality,
            Phone = phone.Length == 0 ? null : phone,
            Email = cells[6].Length == 0 ? null : cells[6],
            Roles = [new PersonRoleDto { Role = nameof(PersonRoleType.Trainee) }],
        };
    }

    private static bool NameDiffers(string fullName, string? fullNameAr, CreatePersonDto file) =>
        SearchNormalizer.Normalize(fullName) != SearchNormalizer.Normalize(file.FullName)
        || (!string.IsNullOrWhiteSpace(fullNameAr) && SearchNormalizer.Normalize(fullNameAr) != SearchNormalizer.Normalize(file.FullNameAr));

    private static bool IsIssuable(BulkIssueRow row) => row.Status is BulkIssueRowStatus.Ready or BulkIssueRowStatus.Warning;

    private static void Invalid(BulkIssueRow row, IEnumerable<(string En, string Ar)> problems)
    {
        var list = problems.ToList();
        row.Status = BulkIssueRowStatus.Invalid;
        row.Problems = [.. row.Problems, .. list.Select(p => p.En)];
        row.ProblemsAr = [.. row.ProblemsAr, .. list.Select(p => p.Ar)];
    }

    private static void Apply(BulkIssueRow row, RowOutcome outcome, DateTime now)
    {
        row.Status = outcome.Status;
        row.Problems = outcome.Problems.Select(p => p.En).ToList();
        row.ProblemsAr = outcome.Problems.Select(p => p.Ar).ToList();
        row.PersonId = outcome.PersonId ?? row.PersonId;
        row.CertificateId = outcome.CertificateId;
        row.UpdatedAt = now;
    }

    // A row's problems in the reader's language.
    private static List<string> ProblemsFor(BulkIssueRow row) =>
        CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "ar" && row.ProblemsAr.Count > 0 ? row.ProblemsAr : row.Problems;

    // A message in English and in Arabic.
    private (string En, string Ar) Text(string key) =>
        (InCulture(English, () => localizer[key].Value), InCulture(Arabic, () => localizer[key].Value));

    private static T InCulture<T>(CultureInfo culture, Func<T> make)
    {
        var previous = CultureInfo.CurrentUICulture;
        CultureInfo.CurrentUICulture = culture;
        try
        {
            return make();
        }
        finally
        {
            CultureInfo.CurrentUICulture = previous;
        }
    }

    private sealed record RowOutcome(BulkIssueRowStatus Status, List<(string En, string Ar)> Problems, Guid? PersonId, Guid? CertificateId);

    private static string Compact(string header) => string.Join(' ', header.Split(' ', StringSplitOptions.RemoveEmptyEntries)).ToLowerInvariant();

    private static string? Limit(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Length > 200 ? value[..200] : value;

    private static string ColumnName(string property, int language) =>
        ColumnOf.TryGetValue(property, out var column) ? Headers[column].Split(" / ")[language] : property;

    private Dictionary<string, string[]>? FieldErrors(CertificateTemplate template, Dictionary<string, string> fields)
    {
        var errors = new Dictionary<string, string[]>();
        foreach (var key in template.Fields.Where(k => !fields.TryGetValue(k, out var v) || string.IsNullOrWhiteSpace(v)))
            errors[$"fields.{key}"] = [localizer["Validation.Required"]];
        foreach (var key in fields.Keys.Where(k => !template.Fields.Contains(k)))
            errors[$"fields.{key}"] = [localizer["Certificates.UnknownField"]];
        return errors.Count == 0 ? null : errors;
    }

    private Task<BulkIssueJob?> LoadAsync(Guid id) =>
        unitOfWork.Repository<BulkIssueJob, Guid>().GetByIdWithSpecAsync(new BulkIssueJobWithSpecs(id));

    private ServiceResult<BulkIssueJobDetailsDto> NotFound(Guid id)
    {
        logger.LogWarning("Bulk issue {JobId} not found", id);
        return ServiceResult<BulkIssueJobDetailsDto>.NotFound(localizer["BulkIssue.NotFound"], "BulkIssue.NotFound");
    }

    private static ServiceResult<BulkIssueJobDetailsDto> Fail(string message, string errorCode, int statusCode = 400) =>
        ServiceResult<BulkIssueJobDetailsDto>.Fail(message, errorCode, statusCode);

    private static T ToProfileDto<T>(BulkIssueJob job, T dto) where T : BulkIssueJobProfileDto
    {
        dto.Id = job.Id;
        dto.CohortId = job.CohortId;
        dto.CohortCode = job.Cohort?.Code ?? string.Empty;
        dto.ProgramTitle = job.Cohort?.Program is { } program ? LocalizedText.Pick(program.Title, program.TitleAr) : string.Empty;
        dto.TemplateCode = job.Template?.TypeCode ?? string.Empty;
        dto.TemplateName = job.Template is null ? string.Empty : LocalizedText.Pick(job.Template.Name, job.Template.NameAr);
        dto.Status = job.Status.ToString();
        dto.TotalRows = job.TotalRows;
        dto.ProcessedRows = job.ProcessedRows;
        dto.SucceededRows = job.SucceededRows;
        dto.FailedRows = job.FailedRows;
        dto.CreatedAt = job.CreatedAt;
        dto.ConfirmedAt = job.ConfirmedAt;
        dto.CompletedAt = job.CompletedAt;
        return dto;
    }

    private static BulkIssueJobDetailsDto ToDetailsDto(BulkIssueJob job)
    {
        var dto = ToProfileDto(job, new BulkIssueJobDetailsDto());
        dto.IssuableRows = job.Status == BulkIssueStatus.Completed ? 0 : job.Rows.Count(IsIssuable);
        dto.InvalidRows = job.Rows.Count(r => r.Status == BulkIssueRowStatus.Invalid);
        dto.Fields = job.Fields;
        dto.Rows = job.Rows.OrderBy(r => r.RowNumber).Select(r => new BulkIssueRowDto
        {
            RowNumber = r.RowNumber,
            FullName = r.FullName,
            FullNameAr = r.FullNameAr,
            IdNumberMasked = r.IdNumberMasked,
            Status = r.Status.ToString(),
            Problems = ProblemsFor(r),
            PersonId = r.PersonId,
            CertificateId = r.CertificateId,
        }).ToList();
        return dto;
    }
}
