using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.AssessmentSpecifications;
using Aiaetar.Repository.Specifications.FileSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AssessmentService.Dtos;
using Aiaetar.Services.Services.CertificatePdfService;
using Aiaetar.Services.Services.FacilityService;
using Aiaetar.Services.Services.FileService.Dtos;

namespace Aiaetar.Services.Services.AssessmentService;

public class MeasurementService(
    IUnitOfWork unitOfWork,
    IPdfRenderer renderer,
    IReportLogos reportLogos,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<MeasurementService> logger) : IMeasurementService
{
    private const string SerialKind = "MQ";

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;
    private DateOnly Today => DateOnly.FromDateTime(CairoTime.FromUtc(Now));

    public async Task<ServiceResult<MeasurementDto>> GetAsync(Guid assessmentId) =>
        await LoadAsync(assessmentId) is { } measurement ? await OkAsync(measurement) : NotFound(assessmentId);

    public async Task<ServiceResult<MeasurementDto>> OpenAsync(Guid callerId, Guid assessmentId)
    {
        logger.LogInformation("User {CallerId} opening the measurement of assessment {AssessmentId}", callerId, assessmentId);
        var assessment = await unitOfWork.Repository<FacilityAssessment, Guid>().GetByIdWithSpecAsync(new FacilityAssessmentWithSpecs(assessmentId));
        if (assessment is null)
            return Fail("Assessments.NotFound", 404);
        if (assessment.Measurement is not null)
            return Fail("Measurements.Exists", 409);

        var now = Now;
        // The number and the measurement commit together, so a failed save doesn't leave a gap in the register.
        await using var transaction = await unitOfWork.BeginTransactionAsync();
        try
        {
            var serial = await unitOfWork.NextDocumentSerialAsync(SerialKind, Today.Year);
            await unitOfWork.Repository<ReadinessMeasurement, Guid>().AddAsync(new ReadinessMeasurement
            {
                AssessmentId = assessmentId,
                Number = $"{SerialKind}-{Today.Year}-{serial:000}",
                CreatedById = callerId,
                CreatedAt = now,
                UpdatedAt = now,
            });
            await unitOfWork.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        // Two people opened it at once.
        catch (DbUpdateException exception)
        {
            await transaction.RollbackAsync();
            unitOfWork.ClearTracking();
            logger.LogWarning(exception, "The measurement of assessment {AssessmentId} was opened twice", assessmentId);
            return Fail("Measurements.Exists", 409);
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        var measurement = (await LoadAsync(assessmentId))!;
        return ServiceResult<MeasurementDto>.Created(measurement.ToDto(null), localizer["Measurements.Opened", measurement.Number]);
    }

    public async Task<ServiceResult<MeasurementDto>> AnswerAsync(Guid assessmentId, AnswerQuestionsDto dto)
    {
        var measurement = await LoadAsync(assessmentId);
        if (measurement is null)
            return NotFound(assessmentId);
        if (measurement.ClosedAt is not null)
            return Fail("Measurements.Closed", 409);

        var files = dto.Answers.Select(a => a.EvidenceFileId).OfType<Guid>().Distinct().ToList();
        if (files.Count > 0 && await unitOfWork.Repository<StoredFile, Guid>().CountWithSpecAsync(StoredFileWithSpecs.ByIds(files)) != files.Count)
            return Fail("Files.NotFound", 400);

        var answers = measurement.Answers.ToDictionary(a => a.Position);
        foreach (var sent in dto.Answers)
        {
            if (!answers.TryGetValue(sent.Position, out var answer))
            {
                answer = new MeasurementAnswer { MeasurementId = measurement.Id, Position = sent.Position };
                measurement.Answers.Add(answer);
            }

            answer.EvidenceReference = Clean(sent.EvidenceReference);
            answer.EvidenceFileId = sent.EvidenceFileId;
            answer.Result = sent.Result is null ? null : Enum.Parse<ItemResult>(sent.Result, ignoreCase: true);
            answer.Note = Clean(sent.Note);
            answer.Responsible = Clean(sent.Responsible);
            answer.DueOn = sent.DueOn;
        }

        // The answers are their own rows, so two people working on different parties never overwrite each other.
        return await SaveAsync(measurement, "Measurements.Saved", signing: false);
    }

    public async Task<ServiceResult<MeasurementDto>> CloseAsync(Guid callerId, Guid assessmentId)
    {
        logger.LogInformation("User {CallerId} closing the measurement of assessment {AssessmentId}", callerId, assessmentId);
        var measurement = await LoadAsync(assessmentId);
        if (measurement is null)
            return NotFound(assessmentId);
        if (measurement.ClosedAt is not null)
            return Fail("Measurements.Closed", 409);

        var score = MeasurementScoring.Calculate(measurement.Answers);
        if (score.Unanswered > 0)
            return Fail("Measurements.Unanswered", 409, score.Unanswered);

        // The form's key: a shortfall states what is missing, who completes it and when; "not applicable" states why.
        var unexplained = measurement.Answers
            .Where(a => a.Result switch
            {
                ItemResult.Partial or ItemResult.Unmet => a.Note is null || !MeasurementScoring.HasPlan(a),
                ItemResult.NotApplicable => a.Note is null,
                _ => false,
            })
            .Select(a => a.Position).Order().Select(p => MeasurementCatalog.Questions[p - 1].Code).ToList();
        if (unexplained.Count > 0)
            return Fail("Measurements.DetailsMissing", 409, string.Join(LocalizedText.IsArabic ? "، " : ", ", unexplained));

        measurement.ClosedById = callerId;
        measurement.ClosedAt = Now;
        return await SaveAsync(measurement, "Measurements.WasClosed");
    }

    // The next weekly round: the answers stay, and the signatures of the previous revision go.
    public async Task<ServiceResult<MeasurementDto>> ReopenAsync(Guid callerId, Guid assessmentId)
    {
        logger.LogInformation("User {CallerId} reopening the measurement of assessment {AssessmentId}", callerId, assessmentId);
        var measurement = await LoadAsync(assessmentId);
        if (measurement is null)
            return NotFound(assessmentId);
        if (measurement.ClosedAt is null)
            return Fail("Measurements.NotClosed", 409);

        measurement.Revision++;
        measurement.ClosedById = null;
        measurement.ClosedAt = null;
        measurement.OwnerCopyFileId = measurement.OperatorCopyFileId = measurement.FacilitiesCopyFileId = null;
        return await SaveAsync(measurement, "Measurements.Reopened");
    }

    public async Task<ServiceResult<MeasurementDto>> AddSignedCopyAsync(Guid assessmentId, SignedCopyDto dto)
    {
        var measurement = await LoadAsync(assessmentId);
        if (measurement is null)
            return NotFound(assessmentId);
        // A party signs the final results: a copy signed before the closure could differ from them.
        if (measurement.ClosedAt is null)
            return Fail("Measurements.NotClosed", 409);
        if (!await unitOfWork.Repository<StoredFile, Guid>().ExistsAsync(dto.FileId))
            return Fail("Files.NotFound", 400);

        switch (Enum.Parse<AssessmentCatalog.Party>(dto.Party, ignoreCase: true))
        {
            case AssessmentCatalog.Party.Owner: measurement.OwnerCopyFileId = dto.FileId; break;
            case AssessmentCatalog.Party.Operator: measurement.OperatorCopyFileId = dto.FileId; break;
            default: measurement.FacilitiesCopyFileId = dto.FileId; break;
        }

        return await SaveAsync(measurement, "Measurements.CopySaved");
    }

    public async Task<ServiceResult<FileDownload>> GetReportAsync(Guid assessmentId, string? party)
    {
        var measurement = await LoadAsync(assessmentId);
        if (measurement is null)
            return NotFound(assessmentId).AsFailure<FileDownload>();

        AssessmentCatalog.Party? only = null;
        if (party is not null)
        {
            if (!Enum.TryParse<AssessmentCatalog.Party>(party, ignoreCase: true, out var parsed) || !Enum.IsDefined(parsed))
                return Fail("Validation.UnknownOption", 400).AsFailure<FileDownload>();
            only = parsed;
        }

        var pdf = await renderer.RenderAsync(MeasurementReportHtmlBuilder.Build(measurement, await SignerAsync(measurement), Today, only, await reportLogos.ForAsync(measurement.Assessment!.Facility)));
        logger.LogInformation("Rendered measurement {Number} for {Party}", measurement.Number, only?.ToString() ?? "everyone");
        return ServiceResult<FileDownload>.Ok(new FileDownload(new MemoryStream(pdf), "application/pdf", $"{measurement.Number}{(only is null ? "" : $"-{only}")}.pdf"));
    }

    // signing: a change to the measurement row itself, which loses against another one saved since it was read.
    private async Task<ServiceResult<MeasurementDto>> SaveAsync(ReadinessMeasurement measurement, string messageKey, bool signing = true)
    {
        measurement.UpdatedAt = Now;
        if (signing)
            measurement.RowVersion = Guid.NewGuid().ToByteArray();
        try
        {
            await unitOfWork.SaveChangesAsync();
        }
        // Closed while an answer was being saved, or two first answers to the same question.
        catch (DbUpdateException exception)
        {
            unitOfWork.ClearTracking();
            logger.LogWarning(exception, "Measurement {Number} changed while it was being saved", measurement.Number);
            return Fail("Common.ChangedConcurrently", 409);
        }

        return await OkAsync(measurement, messageKey);
    }

    private Task<ReadinessMeasurement?> LoadAsync(Guid assessmentId) =>
        unitOfWork.Repository<ReadinessMeasurement, Guid>().GetByIdWithSpecAsync(new ReadinessMeasurementWithSpecs(assessmentId));

    private async Task<string?> SignerAsync(ReadinessMeasurement measurement) =>
        measurement.ClosedById is { } id && await unitOfWork.Repository<User, Guid>().GetByIdAsync(id) is { } user
            ? LocalizedText.Pick(user.FullName, user.FullNameAr)
            : null;

    private async Task<ServiceResult<MeasurementDto>> OkAsync(ReadinessMeasurement measurement, string? messageKey = null) =>
        ServiceResult<MeasurementDto>.Ok(measurement.ToDto(await SignerAsync(measurement)), messageKey is null ? "Success" : localizer[messageKey, measurement.Number]);

    private static string? Clean(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();

    private ServiceResult<MeasurementDto> NotFound(Guid assessmentId)
    {
        logger.LogWarning("Assessment {AssessmentId} has no measurement", assessmentId);
        return ServiceResult<MeasurementDto>.NotFound(localizer["Measurements.NotFound"], "Measurements.NotFound");
    }

    private ServiceResult<MeasurementDto> Fail(string key, int statusCode, params object[] arguments) =>
        ServiceResult<MeasurementDto>.Fail(localizer[key, arguments], key, statusCode);
}
