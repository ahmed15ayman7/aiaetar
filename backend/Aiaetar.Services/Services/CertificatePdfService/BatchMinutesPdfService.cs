using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications;
using Aiaetar.Repository.Specifications.CertificateSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.FacilityService;
using Aiaetar.Services.Services.FileService.Dtos;

namespace Aiaetar.Services.Services.CertificatePdfService;

public interface IBatchMinutesPdfService
{
    // CERT-F04: the approval minutes of a certificate batch, as a printable PDF.
    Task<ServiceResult<FileDownload>> GetMinutesAsync(Guid jobId);
}

// The printed approval minutes of a batch. They list what the batch actually issued, with each certificate's serial,
// and the rows that were refused, so the paper copy on file matches the register.
public class BatchMinutesPdfService(
    IUnitOfWork unitOfWork,
    IPdfRenderer renderer,
    IReportLogos reportLogos,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<BatchMinutesPdfService> logger) : IBatchMinutesPdfService
{
    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<FileDownload>> GetMinutesAsync(Guid jobId)
    {
        var job = await unitOfWork.Repository<BulkIssueJob, Guid>().GetByIdWithSpecAsync(new BulkIssueJobWithSpecs(jobId));
        if (job is null)
            return ServiceResult<FileDownload>.NotFound(localizer["Certificates.BatchNotFound"], "Certificates.BatchNotFound");

        // Minutes of a batch that has not finished issuing would list rows that never became certificates.
        if (job.Status != BulkIssueStatus.Completed)
            return ServiceResult<FileDownload>.Fail(localizer["Certificates.BatchNotCompleted"], "Certificates.BatchNotCompleted", 409);

        var certificateIds = job.Rows.Where(r => r.CertificateId is not null).Select(r => r.CertificateId!.Value).Distinct().ToList();
        var serials = certificateIds.Count == 0
            ? []
            : (await unitOfWork.Repository<Certificate, Guid>().ListAllWithSpecAsync(new CertificatesByIdsSpec(certificateIds)))
                .ToDictionary(c => c.Id, c => c.Serial);

        var preparedBy = await UserNameAsync(job.CreatedById);
        var approvedBy = job.ConfirmedById is { } confirmedById ? await UserNameAsync(confirmedById) : localizer["Certificates.BatchUnconfirmed"].Value;

        var model = new BatchMinutesModel(
            BatchRef: $"CERT-F04-{job.Id.ToString()[..8].ToUpperInvariant()}",
            IssuedOn: DateOnly.FromDateTime(Now),
            TemplateNameAr: job.Template?.NameAr ?? job.Template?.Name ?? string.Empty,
            CohortText: job.Cohort is null ? string.Empty : $"{job.Cohort.Code} · {job.Cohort.Program?.TitleAr ?? job.Cohort.Program?.Title}",
            PreparedBy: preparedBy,
            ApprovedBy: approvedBy,
            TotalRows: job.TotalRows,
            SucceededRows: job.SucceededRows,
            FailedRows: job.FailedRows,
            FacilityAr: job.Cohort?.Facility is { } facility ? facility.NameAr ?? facility.Name : null,
            Logos: await reportLogos.ForAsync(job.Cohort?.Facility),
            Rows: job.Rows
                .OrderBy(r => r.RowNumber)
                .Select(r => new BatchMinutesHtmlBuilder.Row(
                    r.RowNumber,
                    r.FullNameAr ?? r.FullName ?? string.Empty,
                    r.FullName ?? string.Empty,
                    r.CertificateId is { } id && serials.TryGetValue(id, out var serial) ? serial : null,
                    r.Status.ToString()))
                .ToList());

        var pdf = await renderer.RenderAsync(BatchMinutesHtmlBuilder.Build(model));
        logger.LogInformation("Rendered CERT-F04 minutes for batch {JobId} ({Rows} rows)", jobId, model.Rows.Count);
        return ServiceResult<FileDownload>.Ok(new FileDownload(new MemoryStream(pdf), "application/pdf", $"{model.BatchRef}.pdf"));
    }

    private async Task<string> UserNameAsync(Guid userId)
    {
        var user = await unitOfWork.Repository<User, Guid>().GetByIdAsync(userId);
        return user?.FullNameAr ?? user?.FullName ?? string.Empty;
    }
}

// The certificates of one batch, for their serials.
public class CertificatesByIdsSpec : BaseSpecification<Certificate>
{
    public CertificatesByIdsSpec(IReadOnlyCollection<Guid> ids)
        : base(x => ids.Contains(x.Id))
    {
    }
}
