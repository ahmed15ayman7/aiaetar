using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.GroupIssueService.Dtos;

namespace Aiaetar.Services.Services.GroupIssueService;

public interface IGroupIssueService
{
    Task<ServiceResult<GroupIssueResultDto>> IssueAsync(Guid callerId, GroupIssueDto dto);
}
