using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.CertificatePdfService;
using Aiaetar.Services.Services.SettingsService.Dtos;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.SettingsService;

// The one row of institute settings, and the environment values it falls back to. Reads never write: while the table
// is empty the environment answers, and the first save (or the startup seed) creates the row.
public class SystemSettingsService(
    [FromKeyedServices(DataEnvironment.Live)] IUnitOfWork unitOfWork,
    IOptions<UrlSettings> urlOptions,
    IOptions<SessionSettings> sessionOptions,
    IOptions<EmailSettings> emailOptions,
    TimeProvider timeProvider) : ISystemSettingsService
{
    public async Task<EffectiveSettings> GetEffectiveAsync(CancellationToken cancellationToken = default)
    {
        var stored = await LoadAsync();
        return stored is null ? Defaults() : From(stored);
    }

    public async Task<ServiceResult<SystemSettingsDto>> GetAsync(CancellationToken cancellationToken = default)
    {
        var stored = await LoadAsync();
        if (stored is not null)
            return ServiceResult<SystemSettingsDto>.Ok(ToDto(stored));

        var defaults = Defaults();
        return ServiceResult<SystemSettingsDto>.Ok(new SystemSettingsDto
        {
            InstituteNameAr = defaults.InstituteNameAr,
            InstituteNameEn = defaults.InstituteNameEn,
            ContactEmail = defaults.ContactEmail,
            VerificationBaseUrl = defaults.VerificationBaseUrl,
            SessionMinutes = defaults.SessionMinutes,
            Extra = new Dictionary<string, string>(),
            IsStored = false,
        });
    }

    public async Task<ServiceResult<SystemSettingsDto>> UpdateAsync(Guid userId, UpdateSystemSettingsDto dto, CancellationToken cancellationToken = default)
    {
        var repo = unitOfWork.Repository<SystemSetting, Guid>();
        var stored = await repo.GetByIdAsync(SystemSetting.SingletonId);
        var now = timeProvider.GetUtcNow().UtcDateTime;

        if (stored is null)
        {
            stored = new SystemSetting
            {
                Id = SystemSetting.SingletonId,
                InstituteNameAr = string.Empty,
                InstituteNameEn = string.Empty,
                ContactEmail = string.Empty,
                VerificationBaseUrl = string.Empty,
            };
            await repo.AddAsync(stored);
        }

        stored.InstituteNameAr = dto.InstituteNameAr.Trim();
        stored.InstituteNameEn = dto.InstituteNameEn.Trim();
        stored.ContactEmail = dto.ContactEmail.Trim();
        stored.VerificationBaseUrl = dto.VerificationBaseUrl.Trim().TrimEnd('/');
        stored.SessionMinutes = dto.SessionMinutes;
        stored.Extra = dto.Extra is null
            ? new Dictionary<string, string>()
            : dto.Extra.Where(x => !string.IsNullOrWhiteSpace(x.Key)).ToDictionary(x => x.Key.Trim(), x => x.Value);
        stored.UpdatedById = userId;
        stored.UpdatedAt = now;

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return ServiceResult<SystemSettingsDto>.Ok(ToDto(stored));
    }

    public async Task EnsureSeededAsync(CancellationToken cancellationToken = default)
    {
        if (await LoadAsync() is not null)
            return;

        var defaults = Defaults();
        await unitOfWork.Repository<SystemSetting, Guid>().AddAsync(new SystemSetting
        {
            Id = SystemSetting.SingletonId,
            InstituteNameAr = defaults.InstituteNameAr,
            InstituteNameEn = defaults.InstituteNameEn,
            ContactEmail = defaults.ContactEmail,
            VerificationBaseUrl = defaults.VerificationBaseUrl,
            SessionMinutes = defaults.SessionMinutes,
            Extra = new Dictionary<string, string>(),
            UpdatedAt = timeProvider.GetUtcNow().UtcDateTime,
        });
        await unitOfWork.SaveChangesAsync(cancellationToken);
    }

    private Task<SystemSetting?> LoadAsync() =>
        unitOfWork.Repository<SystemSetting, Guid>().GetByIdAsync(SystemSetting.SingletonId);

    // The deployment's own values, exactly as they were before the table existed.
    private EffectiveSettings Defaults() => new(
        CertificateHtmlBuilder.InstituteNameAr,
        CertificateHtmlBuilder.InstituteNameEn,
        emailOptions.Value.ContactEmail,
        urlOptions.Value.SiteLink("verify"),
        Math.Max(1, sessionOptions.Value.SessionHours) * 60);

    private static EffectiveSettings From(SystemSetting stored) => new(
        stored.InstituteNameAr,
        stored.InstituteNameEn,
        stored.ContactEmail,
        stored.VerificationBaseUrl,
        stored.SessionMinutes);

    private static SystemSettingsDto ToDto(SystemSetting stored) => new()
    {
        InstituteNameAr = stored.InstituteNameAr,
        InstituteNameEn = stored.InstituteNameEn,
        ContactEmail = stored.ContactEmail,
        VerificationBaseUrl = stored.VerificationBaseUrl,
        SessionMinutes = stored.SessionMinutes,
        Extra = stored.Extra,
        IsStored = true,
        UpdatedAt = stored.UpdatedAt,
    };
}
