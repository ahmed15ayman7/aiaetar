using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.ReportService.Dtos;

namespace Aiaetar.Services.Services.ReportService;

public interface IReportService
{
    Task<ServiceResult<ReportsSummaryDto>> GetSummaryAsync(int? year);
}
