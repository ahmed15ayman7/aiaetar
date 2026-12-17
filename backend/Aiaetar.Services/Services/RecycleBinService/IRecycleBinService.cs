using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.RecycleBinService.Dtos;

namespace Aiaetar.Services.Services.RecycleBinService;

// The CEO's recycle bin: every record deleted from a register waits here, forever, until restored or deleted for good.
public interface IRecycleBinService
{
    Task<ServiceResult<List<RecycleBinItemDto>>> GetAllAsync();
    Task<ServiceResult> RestoreAsync(string kind, Guid id);

    // Asks for the caller's 2FA code: a record deleted for good can't come back.
    Task<ServiceResult> PurgeAsync(Guid callerId, string kind, Guid id, PurgeRecycleBinItemDto dto);
}
