using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.SettingsService.Dtos;

namespace Aiaetar.Services.Services.SettingsService;

public interface ISystemSettingsService
{
    // Stored values, or the environment defaults when the row does not exist yet.
    Task<EffectiveSettings> GetEffectiveAsync(CancellationToken cancellationToken = default);

    Task<ServiceResult<SystemSettingsDto>> GetAsync(CancellationToken cancellationToken = default);

    Task<ServiceResult<SystemSettingsDto>> UpdateAsync(Guid userId, UpdateSystemSettingsDto dto, CancellationToken cancellationToken = default);

    // Writes the singleton row from the environment when the table is empty, so day one changes nothing.
    Task EnsureSeededAsync(CancellationToken cancellationToken = default);
}
