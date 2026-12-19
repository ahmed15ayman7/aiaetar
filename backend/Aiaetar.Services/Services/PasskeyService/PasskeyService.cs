using System.Security.Cryptography;
using System.Text.Json;

using Microsoft.Extensions.DependencyInjection;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.PasskeyService.Dtos;
using Aiaetar.Services.Services.TokenService;

namespace Aiaetar.Services.Services.PasskeyService;

public class PasskeyService(
    UserManager<User> userManager,
    IPasskeyCeremony ceremony,
    [FromKeyedServices(DataEnvironment.Live)] IUnitOfWork unitOfWork,
    IDistributedCache cache,
    ITokenService tokenService,
    IStringLocalizer<SharedResource> localizer,
    ILogger<PasskeyService> logger) : IPasskeyService
{
    private static readonly TimeSpan CeremonyLifetime = TimeSpan.FromMinutes(5);

    public async Task<ServiceResult<List<PasskeyDto>>> GetAllAsync(Guid userId)
    {
        var user = await userManager.FindByIdAsync(userId.ToString());
        return user is null ? UserNotFound<List<PasskeyDto>>() : ServiceResult<List<PasskeyDto>>.Ok(await ListAsync(user));
    }

    public async Task<ServiceResult<PasskeyOptionsDto>> BeginAddAsync(Guid userId)
    {
        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user is null)
            return UserNotFound<PasskeyOptionsDto>();
        var (options, state) = await ceremony.BeginRegistrationAsync(user);
        return ServiceResult<PasskeyOptionsDto>.Ok(new PasskeyOptionsDto { RequestId = await SaveStateAsync(state, userId), Options = options });
    }

    public async Task<ServiceResult<List<PasskeyDto>>> AddAsync(Guid userId, AddPasskeyDto dto)
    {
        logger.LogInformation("User {UserId} adds a passkey", userId);
        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user is null)
            return UserNotFound<List<PasskeyDto>>();

        if (!await userManager.CheckPasswordAsync(user, dto.CurrentPassword))
        {
            await userManager.AccessFailedAsync(user);
            logger.LogWarning("Wrong password adding a passkey for user {UserId}", userId);
            return ServiceResult<List<PasskeyDto>>.Fail(localizer["Auth.WrongCurrentPassword"], "Auth.WrongCurrentPassword");
        }

        var stored = await TakeStateAsync(dto.RequestId);
        if (stored is null || stored.UserId != userId)
            return Expired<List<PasskeyDto>>();

        var (passkey, error) = await ceremony.FinishRegistrationAsync(dto.Credential, stored.State);
        if (passkey is null)
            return Refused<List<PasskeyDto>>(userId, error);

        passkey.Name = dto.Name.Trim();
        await userManager.AddOrUpdatePasskeyAsync(user, passkey);
        await AuditAsync(user.Id, "PasskeyAdded", passkey.Name);
        return ServiceResult<List<PasskeyDto>>.Ok(await ListAsync(user), localizer["Passkeys.Added"]);
    }

    public async Task<ServiceResult<List<PasskeyDto>>> RemoveAsync(Guid userId, string id)
    {
        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user is null)
            return UserNotFound<List<PasskeyDto>>();

        var credentialId = FromBase64Url(id);
        var passkey = credentialId is null ? null : await userManager.GetPasskeyAsync(user, credentialId);
        if (passkey is null)
        {
            logger.LogWarning("User {UserId} removing an unknown passkey", userId);
            return ServiceResult<List<PasskeyDto>>.NotFound(localizer["Passkeys.NotFound"], "Passkeys.NotFound");
        }

        await userManager.RemovePasskeyAsync(user, passkey.CredentialId);
        await AuditAsync(user.Id, "PasskeyRemoved", passkey.Name);
        return ServiceResult<List<PasskeyDto>>.Ok(await ListAsync(user), localizer["Passkeys.Removed"]);
    }

    public async Task<ServiceResult<PasskeyOptionsDto>> BeginSignInAsync()
    {
        var (options, state) = await ceremony.BeginSignInAsync();
        return ServiceResult<PasskeyOptionsDto>.Ok(new PasskeyOptionsDto { RequestId = await SaveStateAsync(state, null), Options = options });
    }

    public async Task<ServiceResult<User>> VerifySignInAsync(PasskeyLoginDto dto)
    {
        var stored = await TakeStateAsync(dto.RequestId);
        if (stored is null || stored.UserId is not null)
            return Expired<User>();

        var (user, passkey, error) = await ceremony.FinishSignInAsync(dto.Credential, stored.State);
        if (user is null || passkey is null)
            return Refused<User>(null, error);

        // Saves the new signature counter, so a cloned authenticator replaying an old one is noticed next time.
        await userManager.AddOrUpdatePasskeyAsync(user, passkey);
        return ServiceResult<User>.Ok(user);
    }

    private async Task<List<PasskeyDto>> ListAsync(User user) =>
        (await userManager.GetPasskeysAsync(user))
        .OrderBy(x => x.CreatedAt)
        .Select(x => new PasskeyDto { Id = ToBase64Url(x.CredentialId), Name = x.Name ?? string.Empty, CreatedAt = x.CreatedAt.UtcDateTime })
        .ToList();

    private async Task<string> SaveStateAsync(string state, Guid? userId)
    {
        var requestId = Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(32));
        await cache.SetStringAsync(StateKey(requestId), JsonSerializer.Serialize(new CeremonyState(state, userId)),
            new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = CeremonyLifetime });
        return requestId;
    }

    // Single use: the state is gone once read, so a captured answer can't be replayed.
    private async Task<CeremonyState?> TakeStateAsync(string requestId)
    {
        if (string.IsNullOrEmpty(requestId))
            return null;
        var key = StateKey(requestId);
        var stored = await cache.GetStringAsync(key);
        if (stored is null)
            return null;
        await cache.RemoveAsync(key);
        return JsonSerializer.Deserialize<CeremonyState>(stored);
    }

    private string StateKey(string requestId) => $"aiaetar:auth:passkey:{tokenService.Hash(requestId)}";

    private async Task AuditAsync(Guid userId, string action, string? name)
    {
        await unitOfWork.Repository<AuditEntry, Guid>().AddAsync(new AuditEntry
        {
            Action = action,
            Entity = nameof(User),
            EntityId = userId.ToString(),
            ActorId = userId,
            Changes = new() { ["passkey"] = [null, name] },
        });
        await unitOfWork.SaveChangesAsync();
    }

    private ServiceResult<T> UserNotFound<T>() => ServiceResult<T>.Unauthorized(localizer[ErrorCodes.Unauthorized], ErrorCodes.Unauthorized);

    private ServiceResult<T> Expired<T>()
    {
        logger.LogWarning("Passkey answer with an unknown or expired request");
        return ServiceResult<T>.Fail(localizer["Passkeys.Expired"], "Passkeys.Expired");
    }

    private ServiceResult<T> Refused<T>(Guid? userId, string? error)
    {
        logger.LogWarning("Passkey ceremony refused for {UserId}: {Error}", userId, error);
        return ServiceResult<T>.Unauthorized(localizer["Passkeys.Refused"], "Passkeys.Refused");
    }

    private static string ToBase64Url(byte[] bytes) => Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    private static byte[]? FromBase64Url(string value)
    {
        var base64 = value.Replace('-', '+').Replace('_', '/');
        base64 = base64.PadRight(base64.Length + (4 - base64.Length % 4) % 4, '=');
        try
        {
            return Convert.FromBase64String(base64);
        }
        catch (FormatException)
        {
            return null;
        }
    }

    private sealed record CeremonyState(string State, Guid? UserId);
}
