using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AssistantService.Dtos;
using Aiaetar.Services.Services.ManualService.Dtos;

namespace Aiaetar.Services.Services.ManualService;

public interface IManualService
{
    Task<ServiceResult<FacilityManualsDto>> GetAsync(Guid facilityId);
    Task<ServiceResult<FacilityManualsDto>> UploadAsync(Guid callerId, Guid facilityId, Stream content, string? originalName);

    // A page of the manual in use, for checking an answer against its source.
    Task<ServiceResult<ManualPageDto>> GetPageAsync(Guid facilityId, int number);

    Task<ServiceResult<ManualReplyDto>> AskAsync(Guid facilityId, ChatRequestDto request, bool byFacility, CancellationToken cancellationToken);
}

// The background half: reads an uploaded manual into pages. One manual per call; false when none was due.
public interface IManualReadingService
{
    Task<bool> ReadNextAsync(CancellationToken cancellationToken);
}
