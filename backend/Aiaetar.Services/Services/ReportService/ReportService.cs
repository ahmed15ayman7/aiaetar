using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.ReportSpecifications;
using Aiaetar.Repository.Specifications.VerificationSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.ReportService.Dtos;

namespace Aiaetar.Services.Services.ReportService;

// The reports screen's figures, each one counted from the register that owns it. Two queries bring back the
// IssuedAt values for the two years (certificates and other documents), and two counts settle the verification
// figures; nothing is extrapolated from a sample.
public class ReportService(IUnitOfWork unitOfWork, TimeProvider timeProvider, ILogger<ReportService> logger) : IReportService
{
    public async Task<ServiceResult<ReportsSummaryDto>> GetSummaryAsync(int? year)
    {
        var thisYear = year ?? timeProvider.GetUtcNow().Year;
        var from = new DateTime(thisYear - 1, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        var to = new DateTime(thisYear + 1, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        logger.LogInformation("Reading the reports summary for {Year}", thisYear);

        var certificates = await unitOfWork.Repository<Certificate, Guid>()
            .ListAllWithSpecAsync(new IssuedCertificateWithSpecs(from, to));
        var documents = await unitOfWork.Repository<Document, Guid>()
            .ListAllWithSpecAsync(new IssuedDocumentWithSpecs(from, to));

        var issuedAt = certificates.Select(c => c.IssuedAt!.Value)
            .Concat(documents.Select(d => d.IssuedAt!.Value))
            .ToList();

        var attempts = unitOfWork.Repository<VerificationAttempt, Guid>();
        var reports = unitOfWork.Repository<VerificationReport, Guid>();

        return ServiceResult<ReportsSummaryDto>.Ok(new ReportsSummaryDto
        {
            Year = thisYear,
            IssuedThisYear = issuedAt.Count(at => at.Year == thisYear),
            IssuedLastYear = issuedAt.Count(at => at.Year == thisYear - 1),
            IssuedByMonthThisYear = ByMonth(issuedAt, thisYear),
            IssuedLastYearMonths = ByMonth(issuedAt, thisYear - 1),
            VerificationsThisYear = await attempts.CountWithSpecAsync(new VerificationAttemptWithSpecs(
                new VerificationAttemptFilter(null, null, new DateTime(thisYear, 1, 1, 0, 0, 0, DateTimeKind.Utc), to))),
            OpenVerificationReports = await reports.CountWithSpecAsync(new VerificationReportWithSpecs(VerificationReportStatus.New)),
        });
    }

    private static int[] ByMonth(IEnumerable<DateTime> issuedAt, int year)
    {
        var months = new int[12];
        foreach (var at in issuedAt.Where(x => x.Year == year))
            months[at.Month - 1]++;
        return months;
    }
}
