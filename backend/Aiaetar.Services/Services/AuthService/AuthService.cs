using System.Security.Cryptography;
using System.Text.Json;

using Microsoft.Extensions.DependencyInjection;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.IdentitySpecifications;
using Aiaetar.Repository.Specifications.NotificationSpecifications;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AuthService.Dtos;
using Aiaetar.Services.Services.NotificationService;
using Aiaetar.Services.Services.PasskeyService;
using Aiaetar.Services.Services.PasskeyService.Dtos;
using Aiaetar.Services.Services.PermissionService;
using Aiaetar.Services.Services.SettingsService;
using Aiaetar.Services.Services.TokenService;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.AuthService;

public class AuthService(
    UserManager<User> userManager,
    [FromKeyedServices(DataEnvironment.Live)] IUnitOfWork unitOfWork,
    ITokenService tokenService,
    IPermissionService permissionService,
    IPasskeyService passkeys,
    INotificationService notifications,
    LinkTokens linkTokens,
    IDistributedCache cache,
    IOptions<SessionSettings> sessionOptions,
    ISystemSettingsService systemSettings,
    TimeProvider timeProvider,
    DataEnvironment dataEnvironment,
    IStringLocalizer<SharedResource> localizer,
    ILogger<AuthService> logger) : IAuthService
{
    private const int RecoveryCodeCount = 10;
    private static readonly User TimingDummy = new() { FullName = "timing" };
    private static readonly string TimingDummyHash = new PasswordHasher<User>().HashPassword(TimingDummy, Guid.NewGuid().ToString());
    private readonly SessionSettings _sessions = sessionOptions.Value;

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<LoginResultDto>> LoginAsync(LoginDto dto, ClientInfo client)
    {
        logger.LogInformation("Login attempt from {IpAddress}", client.IpAddress);

        var user = await userManager.FindByEmailAsync(dto.Email);
        if (user is null)
        {
            // Same hashing cost as a real check, so response time doesn't reveal which emails exist.
            userManager.PasswordHasher.VerifyHashedPassword(TimingDummy, TimingDummyHash, dto.Password);
            await RecordSignInFailedAsync(null, dto.Email, "unknown email");
            return InvalidCredentials<LoginResultDto>();
        }

        if (await userManager.IsLockedOutAsync(user))
        {
            await RecordSignInFailedAsync(user.Id, null, "locked out");
            return LockedOut<LoginResultDto>(user);
        }

        if (!await userManager.CheckPasswordAsync(user, dto.Password))
        {
            await RecordSignInFailedAsync(user.Id, null, "wrong password");
            await userManager.AccessFailedAsync(user);
            return await userManager.IsLockedOutAsync(user) ? LockedOut<LoginResultDto>(user) : InvalidCredentials<LoginResultDto>();
        }

        // Reachable only with the right password, so it reveals nothing to someone guessing (CLAUDE.md "Security").
        if (!user.IsActive)
        {
            logger.LogWarning("Login refused for deactivated user {UserId}", user.Id);
            await RecordSignInFailedAsync(user.Id, null, "account deactivated");
            return ServiceResult<LoginResultDto>.Forbidden(localizer["Auth.AccountDisabled"], "Auth.AccountDisabled");
        }

        // With 2FA the counter resets only after the second factor, so wrong codes add up to a lockout across challenges.
        if (!user.TwoFactorEnabled)
            await userManager.ResetAccessFailedCountAsync(user);

        if (user.TwoFactorEnabled)
        {
            var (challengeToken, expiresAt) = await CreateChallengeAsync(user.Id, dto.RememberMe);
            return ServiceResult<LoginResultDto>.Ok(new LoginResultDto
            {
                Status = LoginStatus.TwoFactorRequired,
                ChallengeToken = challengeToken,
                ChallengeExpiresAt = expiresAt,
            });
        }

        var tokens = await OpenSessionAsync(user, AuthenticationLevel.Password, dto.RememberMe, client);
        var permissions = await permissionService.GetEffectivePermissionsAsync(user.Id);
        return ServiceResult<LoginResultDto>.Ok(new LoginResultDto
        {
            Status = LoginStatus.Succeeded,
            Tokens = tokens,
            TwoFactorSetupRequired = PermissionCalculator.RequiresTwoFactor(permissions),
        });
    }

    public async Task<ServiceResult<LoginResultDto>> CompleteTwoFactorLoginAsync(TwoFactorLoginDto dto, ClientInfo client)
    {
        var key = ChallengeKey(dto.ChallengeToken);
        var stored = await cache.GetStringAsync(key);
        var challenge = stored is null ? null : JsonSerializer.Deserialize<TwoFactorChallenge>(stored);
        if (challenge is null)
        {
            logger.LogWarning("Two-factor login with an unknown or expired challenge");
            return ServiceResult<LoginResultDto>.Unauthorized(localizer["Auth.ChallengeExpired"], "Auth.ChallengeExpired");
        }

        var user = await userManager.FindByIdAsync(challenge.UserId.ToString());
        if (user is null || !user.IsActive)
        {
            await cache.RemoveAsync(key);
            return ServiceResult<LoginResultDto>.Unauthorized(localizer["Auth.ChallengeExpired"], "Auth.ChallengeExpired");
        }

        if (await userManager.IsLockedOutAsync(user))
        {
            await cache.RemoveAsync(key);
            return LockedOut<LoginResultDto>(user);
        }

        var verified = !string.IsNullOrWhiteSpace(dto.RecoveryCode)
            ? (await userManager.RedeemTwoFactorRecoveryCodeAsync(user, NormalizeRecoveryCode(dto.RecoveryCode))).Succeeded
            : await VerifyAuthenticatorCodeAsync(user, dto.Code);

        if (!verified)
        {
            await RecordSignInFailedAsync(user.Id, null, "wrong two-factor code");
            await userManager.AccessFailedAsync(user);
            var attempts = challenge.Attempts + 1;
            if (attempts >= _sessions.TwoFactorChallengeMaxAttempts)
                await cache.RemoveAsync(key);
            else
                await cache.SetStringAsync(key, JsonSerializer.Serialize(challenge with { Attempts = attempts }), ChallengeCacheOptions(challenge.ExpiresAt));

            logger.LogWarning("Wrong two-factor code for user {UserId}, attempt {Attempt}", user.Id, attempts);
            return await userManager.IsLockedOutAsync(user)
                ? LockedOut<LoginResultDto>(user)
                : ServiceResult<LoginResultDto>.Unauthorized(localizer["Auth.InvalidTwoFactorCode"], "Auth.InvalidTwoFactorCode");
        }

        await cache.RemoveAsync(key); // single use
        await userManager.ResetAccessFailedCountAsync(user);

        var tokens = await OpenSessionAsync(user, AuthenticationLevel.MultiFactor, challenge.RememberMe, client);
        return ServiceResult<LoginResultDto>.Ok(new LoginResultDto { Status = LoginStatus.Succeeded, Tokens = tokens });
    }

    // A passkey proves possession and the user's PIN or biometric at once, so its session counts as multi-factor.
    public async Task<ServiceResult<LoginResultDto>> CompletePasskeyLoginAsync(PasskeyLoginDto dto, ClientInfo client)
    {
        logger.LogInformation("Passkey login attempt from {IpAddress}", client.IpAddress);
        var verified = await passkeys.VerifySignInAsync(dto);
        if (!verified.Success)
        {
            await RecordSignInFailedAsync(null, null, "passkey refused");
            return ServiceResult<LoginResultDto>.Fail(verified.Message ?? string.Empty, verified.ErrorCode ?? "Passkeys.Refused", verified.StatusCode);
        }

        var user = verified.Data!;
        if (await userManager.IsLockedOutAsync(user))
        {
            await RecordSignInFailedAsync(user.Id, null, "locked out");
            return LockedOut<LoginResultDto>(user);
        }

        if (!user.IsActive)
        {
            logger.LogWarning("Passkey login refused for deactivated user {UserId}", user.Id);
            await RecordSignInFailedAsync(user.Id, null, "account deactivated");
            return ServiceResult<LoginResultDto>.Forbidden(localizer["Auth.AccountDisabled"], "Auth.AccountDisabled");
        }

        await userManager.ResetAccessFailedCountAsync(user);
        var tokens = await OpenSessionAsync(user, AuthenticationLevel.MultiFactor, dto.RememberMe, client);
        return ServiceResult<LoginResultDto>.Ok(new LoginResultDto { Status = LoginStatus.Succeeded, Tokens = tokens });
    }

    public async Task<ServiceResult<TokenPairDto>> RefreshAsync(RefreshTokenDto dto)
    {
        var now = Now;
        var token = await unitOfWork.Repository<RefreshToken, Guid>()
            .GetByIdWithSpecAsync(new RefreshTokenWithSpecs(tokenService.Hash(dto.RefreshToken)));
        if (token?.Session?.User is null)
            return InvalidRefreshToken<TokenPairDto>();

        var session = token.Session;
        if (token.ConsumedAt is not null)
        {
            // A used token came back: it was copied. End the whole session so neither copy works.
            logger.LogWarning("Refresh token reuse on session {SessionId} of user {UserId}; revoking the session", session.Id, session.UserId);
            await RevokeSessionEntityAsync(session, now);
            return InvalidRefreshToken<TokenPairDto>();
        }

        if (session.RevokedAt is not null || session.ExpiresAt <= now || !session.User.IsActive)
            return InvalidRefreshToken<TokenPairDto>();

        if (!await unitOfWork.TryConsumeRefreshTokenAsync(token.Id, now))
            return InvalidRefreshToken<TokenPairDto>(); // a parallel refresh with the same token got there first

        var (refreshToken, hash) = tokenService.CreateRefreshToken();
        await unitOfWork.Repository<RefreshToken, Guid>().AddAsync(new RefreshToken { SessionId = session.Id, TokenHash = hash });
        session.LastUsedAt = now;
        session.UpdatedAt = now;
        unitOfWork.Repository<UserSession, Guid>().Update(session);
        await unitOfWork.SaveChangesAsync();

        var (accessToken, accessExpiresAt) = tokenService.CreateAccessToken(session.User, session.Id, session.AuthenticationLevel);
        return ServiceResult<TokenPairDto>.Ok(new TokenPairDto
        {
            AccessToken = accessToken,
            AccessTokenExpiresAt = accessExpiresAt,
            RefreshToken = refreshToken,
            RefreshTokenExpiresAt = session.ExpiresAt,
            SessionId = session.Id,
        });
    }

    public async Task<ServiceResult> LogoutAsync(RefreshTokenDto dto)
    {
        var token = await unitOfWork.Repository<RefreshToken, Guid>()
            .GetByIdWithSpecAsync(new RefreshTokenWithSpecs(tokenService.Hash(dto.RefreshToken)));

        // Logging out with an unknown or already-ended token is not an error: the outcome the caller wants holds.
        if (token?.Session is { RevokedAt: null } session)
        {
            await RevokeSessionEntityAsync(session, Now);
            logger.LogInformation("User {UserId} logged out of session {SessionId}", session.UserId, session.Id);
        }

        return ServiceResult.Ok(localizer["Auth.LoggedOut"]);
    }

    public async Task<ServiceResult<CurrentUserDto>> GetCurrentUserAsync(Guid userId)
    {
        var user = await unitOfWork.Repository<User, Guid>().GetByIdWithSpecAsync(new UserWithSpecs(userId));
        if (user is null || !user.IsActive)
            return ServiceResult<CurrentUserDto>.Unauthorized(localizer[ErrorCodes.Unauthorized], ErrorCodes.Unauthorized);

        var permissions = await permissionService.GetEffectivePermissionsAsync(userId);
        var role = user.UserRoles.Select(r => r.Role).FirstOrDefault();
        return ServiceResult<CurrentUserDto>.Ok(new CurrentUserDto
        {
            Id = user.Id,
            Email = user.Email ?? string.Empty,
            FullName = LocalizedText.Pick(user.FullName, user.FullNameAr),
            PreferredLanguage = user.PreferredLanguage.ToString().ToLowerInvariant(),
            Role = role?.Name,
            RoleDisplayName = role is null ? null : LocalizedText.Pick(role.DisplayName, role.DisplayNameAr),
            TwoFactorEnabled = user.TwoFactorEnabled,
            TwoFactorRequired = PermissionCalculator.RequiresTwoFactor(permissions),
            Permissions = permissions.Order().ToList(),
            Portal = await PortalAsync(user),
            TestEnvironmentAvailable = user.FacilityId is null && dataEnvironment.TestAvailable,
        });
    }

    private async Task<PortalInfoDto?> PortalAsync(User user)
    {
        if (user.FacilityId is not { } facilityId)
            return null;
        var member = (await unitOfWork.Repository<User, Guid>().ListAllWithSpecAsync(UserWithSpecs.OfFacility(facilityId, user.Id))).Single();
        var facility = member.Facility;
        return new PortalInfoDto
        {
            Open = facility is { IsActive: true, DeletedAt: null },
            Facility = LocalizedText.Pick(facility?.Name ?? string.Empty, facility?.NameAr),
            Holding = facility?.Holding is { } holding ? LocalizedText.Pick(holding.Name, holding.NameAr) : null,
            Role = member.FacilityRole!.Value.ToString(),
            DepartmentId = member.DepartmentId,
            Department = member.Department is { } department ? LocalizedText.Pick(department.Name, department.NameAr) : null,
            Sections = PortalSections.Of(member),
        };
    }

    public async Task<ServiceResult> ChangePasswordAsync(Guid userId, Guid sessionId, ChangePasswordDto dto)
    {
        logger.LogInformation("User {UserId} changing password", userId);
        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user is null)
            return ServiceResult.Unauthorized(localizer[ErrorCodes.Unauthorized], ErrorCodes.Unauthorized);

        var result = await userManager.ChangePasswordAsync(user, dto.CurrentPassword, dto.NewPassword);
        if (!result.Succeeded)
        {
            logger.LogWarning("Password change rejected for user {UserId}", userId);
            return result.Errors.Any(e => e.Code == nameof(IdentityErrorDescriber.PasswordMismatch))
                ? ServiceResult.Fail(localizer["Auth.WrongCurrentPassword"], "Auth.WrongCurrentPassword")
                : ServiceResult.ValidationError(IdentityErrors("newPassword", result), localizer["Auth.PasswordRejected"], "Auth.PasswordRejected");
        }

        // Every other device must sign in again with the new password.
        await unitOfWork.RevokeUserSessionsAsync(userId, Now, exceptSessionId: sessionId);
        return ServiceResult.Ok(localizer["Auth.PasswordChanged"]);
    }

    public async Task<ServiceResult> ForgotPasswordAsync(ForgotPasswordDto dto)
    {
        var user = await userManager.FindByEmailAsync(dto.Email);
        // At most one reset email an hour per user, so this public form can't flood an inbox or use up the daily email limit.
        if (user is { IsActive: true }
            && await unitOfWork.Repository<EmailMessage, Guid>().CountWithSpecAsync(new EmailMessageWithSpecs(new EmailMessageFilter(
                null, EmailTemplateCatalog.PasswordReset, null, user.Id, Now.AddHours(-1), null))) == 0)
        {
            await notifications.QueuePasswordResetAsync(user, await userManager.GeneratePasswordResetTokenAsync(user));
            await unitOfWork.SaveChangesAsync();
            logger.LogInformation("Password reset email queued for user {UserId}", user.Id);
        }
        else
        {
            logger.LogInformation("Password reset not queued: unknown or inactive account, or one already sent this hour");
        }

        return ServiceResult.Ok(localizer["Auth.ResetEmailSent"]);
    }

    public async Task<ServiceResult> ResetPasswordAsync(ResetPasswordDto dto)
    {
        var user = await userManager.FindByIdAsync(dto.UserId.ToString());
        if (user is not { IsActive: true })
            return ResetLinkInvalid(dto.UserId);

        var result = await userManager.ResetPasswordAsync(user, dto.Token, dto.NewPassword);
        if (!result.Succeeded)
        {
            return result.Errors.Any(e => e.Code == nameof(IdentityErrorDescriber.InvalidToken))
                ? ResetLinkInvalid(dto.UserId)
                : ServiceResult.ValidationError(IdentityErrors("newPassword", result), localizer["Auth.PasswordRejected"], "Auth.PasswordRejected");
        }

        // A reset is also how a locked-out user gets back in; and every existing session ends.
        await userManager.SetLockoutEndDateAsync(user, null);
        await userManager.ResetAccessFailedCountAsync(user);
        await unitOfWork.RevokeUserSessionsAsync(user.Id, Now);
        logger.LogInformation("User {UserId} set a new password from an email link", user.Id);
        return ServiceResult.Ok(localizer["Auth.PasswordSet"]);
    }

    public async Task<ServiceResult> NotMeAsync(NotMeDto dto)
    {
        if (linkTokens.Read(LinkTokens.NotMe, dto.Token) is not { } userId || await userManager.FindByIdAsync(userId.ToString()) is not { } user)
        {
            logger.LogWarning("\"Not me\" link refused");
            return ServiceResult.Fail(localizer["Notifications.LinkInvalid"], "Notifications.LinkInvalid");
        }

        var ended = await unitOfWork.RevokeUserSessionsAsync(user.Id, Now);
        await userManager.UpdateSecurityStampAsync(user); // voids any reset or invitation link already sent
        logger.LogWarning("User {UserId} reported unrecognized activity: {Count} sessions ended", user.Id, ended);
        return ServiceResult.Ok(localizer["Auth.SessionsEnded"]);
    }

    public async Task<ServiceResult<TwoFactorSetupDto>> GetTwoFactorSetupAsync(Guid userId)
    {
        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user is null)
            return ServiceResult<TwoFactorSetupDto>.Unauthorized(localizer[ErrorCodes.Unauthorized], ErrorCodes.Unauthorized);

        if (user.TwoFactorEnabled)
            return ServiceResult<TwoFactorSetupDto>.Conflict(localizer["Auth.TwoFactorAlreadyEnabled"], "Auth.TwoFactorAlreadyEnabled");

        var key = await userManager.GetAuthenticatorKeyAsync(user);
        if (string.IsNullOrEmpty(key))
        {
            await userManager.ResetAuthenticatorKeyAsync(user);
            key = await userManager.GetAuthenticatorKeyAsync(user);
        }

        var issuer = Uri.EscapeDataString(_sessions.AuthenticatorIssuer);
        var account = Uri.EscapeDataString(user.Email ?? user.Id.ToString());
        return ServiceResult<TwoFactorSetupDto>.Ok(new TwoFactorSetupDto
        {
            // The same characters the URI carries, grouped in fours for reading aloud: the printed key and the QR must
            // never look like two different secrets.
            SharedKey = string.Join(' ', key!.Chunk(4).Select(c => new string(c))),
            AuthenticatorUri = $"otpauth://totp/{issuer}:{account}?secret={key}&issuer={issuer}&digits=6",
        });
    }

    public async Task<ServiceResult<TwoFactorEnabledDto>> EnableTwoFactorAsync(Guid userId, Guid sessionId, TwoFactorCodeDto dto, ClientInfo client)
    {
        logger.LogInformation("User {UserId} enabling two-factor authentication", userId);
        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user is null)
            return ServiceResult<TwoFactorEnabledDto>.Unauthorized(localizer[ErrorCodes.Unauthorized], ErrorCodes.Unauthorized);

        if (user.TwoFactorEnabled)
            return ServiceResult<TwoFactorEnabledDto>.Conflict(localizer["Auth.TwoFactorAlreadyEnabled"], "Auth.TwoFactorAlreadyEnabled");

        if (!await VerifyAuthenticatorCodeAsync(user, dto.Code))
            return ServiceResult<TwoFactorEnabledDto>.Fail(localizer["Auth.InvalidTwoFactorCode"], "Auth.InvalidTwoFactorCode");

        await userManager.SetTwoFactorEnabledAsync(user, true);
        var recoveryCodes = await userManager.GenerateNewTwoFactorRecoveryCodesAsync(user, RecoveryCodeCount);

        // Swap the password-only session the request came from for a multi-factor one.
        var current = await unitOfWork.Repository<UserSession, Guid>().GetByIdWithSpecAsync(new UserSessionWithSpecs(sessionId, userId));
        var rememberMe = current?.RememberMe ?? false;
        if (current is { RevokedAt: null })
            await RevokeSessionEntityAsync(current, Now);

        var tokens = await OpenSessionAsync(user, AuthenticationLevel.MultiFactor, rememberMe, client);
        return ServiceResult<TwoFactorEnabledDto>.Ok(new TwoFactorEnabledDto
        {
            RecoveryCodes = recoveryCodes?.ToList() ?? [],
            Tokens = tokens,
        });
    }

    public async Task<ServiceResult> DisableTwoFactorAsync(Guid userId, Guid sessionId, TwoFactorCodeDto dto)
    {
        logger.LogInformation("User {UserId} disabling two-factor authentication", userId);
        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user is null)
            return ServiceResult.Unauthorized(localizer[ErrorCodes.Unauthorized], ErrorCodes.Unauthorized);

        if (!user.TwoFactorEnabled)
            return ServiceResult.Conflict(localizer["Auth.TwoFactorNotEnabled"], "Auth.TwoFactorNotEnabled");

        var permissions = await permissionService.GetEffectivePermissionsAsync(userId);
        if (PermissionCalculator.RequiresTwoFactor(permissions))
            return ServiceResult.Forbidden(localizer["Auth.TwoFactorMandatory"], "Auth.TwoFactorMandatory");

        if (!await VerifyCodeCountingFailuresAsync(user, dto.Code))
            return ServiceResult.Fail(localizer["Auth.InvalidTwoFactorCode"], "Auth.InvalidTwoFactorCode");

        await userManager.SetTwoFactorEnabledAsync(user, false);
        await userManager.ResetAuthenticatorKeyAsync(user);

        // Sessions opened with the second factor would keep it: everywhere else signs in again with the password only.
        var ended = await unitOfWork.RevokeUserSessionsAsync(userId, Now, exceptSessionId: sessionId);
        logger.LogInformation("Two-factor disabled for user {UserId}; {Count} other sessions ended", userId, ended);
        return ServiceResult.Ok(localizer["Auth.TwoFactorDisabled"]);
    }

    // A new phone: the old authenticator stops working and the account enrols again at once. Allowed even where the
    // second factor is mandatory (disabling is not), because the session goes straight back to enrolment. Proven with
    // the current app's code or, for a lost phone, a recovery code.
    public async Task<ServiceResult> ResetTwoFactorAsync(Guid userId, Guid sessionId, ResetTwoFactorDto dto)
    {
        logger.LogInformation("User {UserId} resetting two-factor authentication", userId);
        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user is null)
            return ServiceResult.Unauthorized(localizer[ErrorCodes.Unauthorized], ErrorCodes.Unauthorized);

        if (!user.TwoFactorEnabled)
            return ServiceResult.Conflict(localizer["Auth.TwoFactorNotEnabled"], "Auth.TwoFactorNotEnabled");

        var proven = !await userManager.IsLockedOutAsync(user)
            && (await VerifyAuthenticatorCodeAsync(user, dto.Code)
                || (await userManager.RedeemTwoFactorRecoveryCodeAsync(user, NormalizeRecoveryCode(dto.Code))).Succeeded);
        if (!proven)
        {
            await userManager.AccessFailedAsync(user);
            logger.LogWarning("Wrong code on a two-factor reset for user {UserId}", userId);
            return ServiceResult.Fail(localizer["Auth.InvalidTwoFactorCode"], "Auth.InvalidTwoFactorCode");
        }

        await userManager.SetTwoFactorEnabledAsync(user, false);
        await userManager.ResetAuthenticatorKeyAsync(user);
        var ended = await unitOfWork.RevokeUserSessionsAsync(userId, Now, exceptSessionId: sessionId);
        logger.LogInformation("Two-factor reset for user {UserId}; {Count} other sessions ended", userId, ended);
        return ServiceResult.Ok(localizer["Auth.TwoFactorReset"]);
    }

    public async Task<ServiceResult<RecoveryCodesDto>> RegenerateRecoveryCodesAsync(Guid userId, TwoFactorCodeDto dto)
    {
        logger.LogInformation("User {UserId} regenerating recovery codes", userId);
        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user is null)
            return ServiceResult<RecoveryCodesDto>.Unauthorized(localizer[ErrorCodes.Unauthorized], ErrorCodes.Unauthorized);

        if (!user.TwoFactorEnabled)
            return ServiceResult<RecoveryCodesDto>.Conflict(localizer["Auth.TwoFactorNotEnabled"], "Auth.TwoFactorNotEnabled");

        if (!await VerifyCodeCountingFailuresAsync(user, dto.Code))
            return ServiceResult<RecoveryCodesDto>.Fail(localizer["Auth.InvalidTwoFactorCode"], "Auth.InvalidTwoFactorCode");

        var codes = await userManager.GenerateNewTwoFactorRecoveryCodesAsync(user, RecoveryCodeCount);
        return ServiceResult<RecoveryCodesDto>.Ok(new RecoveryCodesDto { RecoveryCodes = codes?.ToList() ?? [] });
    }

    public async Task<ServiceResult<IReadOnlyList<SessionDto>>> GetSessionsAsync(Guid userId, Guid currentSessionId)
    {
        var sessions = await unitOfWork.Repository<UserSession, Guid>().ListAllWithSpecAsync(new UserSessionWithSpecs(userId, Now));
        IReadOnlyList<SessionDto> items = sessions.Select(s => new SessionDto
        {
            Id = s.Id,
            IsCurrent = s.Id == currentSessionId,
            RememberMe = s.RememberMe,
            MultiFactor = s.AuthenticationLevel == AuthenticationLevel.MultiFactor,
            IpAddress = s.IpAddress,
            UserAgent = s.UserAgent,
            CreatedAt = s.CreatedAt,
            LastUsedAt = s.LastUsedAt,
            ExpiresAt = s.ExpiresAt,
        }).ToList();

        return ServiceResult<IReadOnlyList<SessionDto>>.Ok(items);
    }

    public async Task<ServiceResult> RevokeSessionAsync(Guid userId, Guid sessionId)
    {
        var session = await unitOfWork.Repository<UserSession, Guid>().GetByIdWithSpecAsync(new UserSessionWithSpecs(sessionId, userId));
        if (session is null)
        {
            logger.LogWarning("Session {SessionId} not found for user {UserId}", sessionId, userId);
            return ServiceResult.NotFound(localizer["Auth.SessionNotFound"], "Auth.SessionNotFound");
        }

        if (session.RevokedAt is null)
            await RevokeSessionEntityAsync(session, Now);

        return ServiceResult.Ok(localizer["Auth.SessionRevoked"]);
    }

    // shortcut: one primary-key lookup per authenticated request; cache it in Redis (cleared on revoke) if it shows in traces.
    public async Task<bool> IsSessionLiveAsync(Guid userId, Guid sessionId) =>
        await unitOfWork.Repository<UserSession, Guid>().CountWithSpecAsync(UserSessionWithSpecs.Live(sessionId, userId, Now)) > 0;

    public async Task<ServiceResult> RevokeOtherSessionsAsync(Guid userId, Guid currentSessionId)
    {
        var count = await unitOfWork.RevokeUserSessionsAsync(userId, Now, exceptSessionId: currentSessionId);
        logger.LogInformation("Revoked {Count} other sessions of user {UserId}", count, userId);
        return ServiceResult.Ok(localizer["Auth.OtherSessionsRevoked"]);
    }

    private async Task<TokenPairDto> OpenSessionAsync(User user, AuthenticationLevel level, bool rememberMe, ClientInfo client)
    {
        var now = Now;
        var session = new UserSession
        {
            UserId = user.Id,
            AuthenticationLevel = level,
            RememberMe = rememberMe,
            IpAddress = client.IpAddress,
            UserAgent = Truncate(client.UserAgent, 512),
            CreatedAt = now,
            UpdatedAt = now,
            LastUsedAt = now,
            // Remember-me keeps its configured hours; an ordinary session lasts what the settings screen says.
            ExpiresAt = rememberMe
                ? now.AddHours(_sessions.RememberMeHours)
                : now.AddMinutes((await systemSettings.GetEffectiveAsync()).SessionMinutes),
        };
        var (refreshToken, hash) = tokenService.CreateRefreshToken();
        session.RefreshTokens.Add(new RefreshToken { TokenHash = hash, CreatedAt = now, UpdatedAt = now });

        user.LastLoginAt = now;
        user.UpdatedAt = now;

        // Scope: an alert for a sign-in from a device (browser) this account never used. Not for the first sign-in ever.
        var sessions = unitOfWork.Repository<UserSession, Guid>();
        if (await sessions.CountWithSpecAsync(UserSessionWithSpecs.FromDevice(user.Id, session.UserAgent)) == 0
            && await sessions.CountWithSpecAsync(UserSessionWithSpecs.AllOf(user.Id)) > 0)
        {
            await notifications.QueueSecurityAlertAsync(user, SecurityEvent.NewDeviceSignIn, subjectName: null, actor: null,
                device: $"{Truncate(client.UserAgent, 120) ?? "—"} · {IpMasker.Mask(client.IpAddress) ?? "—"}");
        }

        await unitOfWork.Repository<UserSession, Guid>().AddAsync(session);
        await unitOfWork.Repository<AuditEntry, Guid>().AddAsync(new AuditEntry
        {
            Action = "SignedIn",
            Entity = nameof(User),
            EntityId = user.Id.ToString(),
            ActorId = user.Id, // the request carries no token yet
            Changes = new() { ["level"] = [null, level.ToString()] },
        });
        unitOfWork.Repository<User, Guid>().Update(user);
        await unitOfWork.SaveChangesAsync();
        logger.LogInformation("User {UserId} signed in, session {SessionId}, level {Level}", user.Id, session.Id, level);

        var (accessToken, accessExpiresAt) = tokenService.CreateAccessToken(user, session.Id, level);
        return new TokenPairDto
        {
            AccessToken = accessToken,
            AccessTokenExpiresAt = accessExpiresAt,
            RefreshToken = refreshToken,
            RefreshTokenExpiresAt = session.ExpiresAt,
            SessionId = session.Id,
        };
    }

    private async Task RevokeSessionEntityAsync(UserSession session, DateTime now)
    {
        session.RevokedAt = now;
        session.UpdatedAt = now;
        unitOfWork.Repository<UserSession, Guid>().Update(session);
        await unitOfWork.SaveChangesAsync();
    }

    private async Task<(string Token, DateTime ExpiresAt)> CreateChallengeAsync(Guid userId, bool rememberMe)
    {
        var token = Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(32));
        var expiresAt = Now.AddMinutes(_sessions.TwoFactorChallengeMinutes);
        var challenge = new TwoFactorChallenge(userId, rememberMe, expiresAt, Attempts: 0);
        await cache.SetStringAsync(ChallengeKey(token), JsonSerializer.Serialize(challenge), ChallengeCacheOptions(expiresAt));
        return (token, expiresAt);
    }

    private static DistributedCacheEntryOptions ChallengeCacheOptions(DateTime expiresAt) =>
        new() { AbsoluteExpiration = new DateTimeOffset(expiresAt, TimeSpan.Zero) };

    private string ChallengeKey(string challengeToken) => $"aiaetar:auth:2fa-challenge:{tokenService.Hash(challengeToken)}";

    private async Task<bool> VerifyAuthenticatorCodeAsync(User user, string? code)
    {
        var cleaned = code?.Replace(" ", string.Empty).Replace("-", string.Empty);
        return !string.IsNullOrEmpty(cleaned)
            && await userManager.VerifyTwoFactorTokenAsync(user, userManager.Options.Tokens.AuthenticatorTokenProvider, cleaned);
    }

    // Wrong codes on these account settings count toward the same lockout as sign-in, so a stolen session can't guess them.
    private async Task<bool> VerifyCodeCountingFailuresAsync(User user, string? code)
    {
        if (await userManager.IsLockedOutAsync(user))
            return false;
        if (await VerifyAuthenticatorCodeAsync(user, code))
            return true;

        await userManager.AccessFailedAsync(user);
        logger.LogWarning("Wrong two-factor code on an account setting for user {UserId}", user.Id);
        return false;
    }

    private static string NormalizeRecoveryCode(string code) => code.Replace(" ", string.Empty).Trim();

    private static string? Truncate(string? value, int max) => value is { Length: > 0 } && value.Length > max ? value[..max] : value;

    // Scope: failed sign-ins are audited. Saved at once: the request ends in a failure, with nothing else to save.
    private async Task RecordSignInFailedAsync(Guid? userId, string? email, string reason)
    {
        var changes = new Dictionary<string, string?[]> { ["reason"] = [null, reason] };
        if (email is not null)
            changes["email"] = [null, email.Length > 256 ? email[..256] : email];
        await unitOfWork.Repository<AuditEntry, Guid>().AddAsync(new AuditEntry
        {
            Action = "SignInFailed",
            Entity = nameof(User),
            EntityId = userId?.ToString(),
            Changes = changes,
        });
        await unitOfWork.SaveChangesAsync();
    }

    private ServiceResult ResetLinkInvalid(Guid userId)
    {
        logger.LogWarning("Password link refused for user {UserId}", userId);
        return ServiceResult.Fail(localizer["Auth.ResetLinkInvalid"], "Auth.ResetLinkInvalid");
    }

    private ServiceResult<T> InvalidCredentials<T>()
    {
        logger.LogWarning("Login failed: invalid credentials");
        return ServiceResult<T>.Unauthorized(localizer["Auth.InvalidCredentials"], "Auth.InvalidCredentials");
    }

    private ServiceResult<T> LockedOut<T>(User user)
    {
        logger.LogWarning("Login refused: user {UserId} is locked out until {LockoutEnd}", user.Id, user.LockoutEnd);
        return ServiceResult<T>.Fail(localizer["Auth.LockedOut"], "Auth.LockedOut", 423);
    }

    private ServiceResult<T> InvalidRefreshToken<T>() =>
        ServiceResult<T>.Unauthorized(localizer["Auth.InvalidRefreshToken"], "Auth.InvalidRefreshToken");

    private static Dictionary<string, string[]> IdentityErrors(string field, IdentityResult result) =>
        new() { [field] = result.Errors.Select(e => e.Code).ToArray() };

    private sealed record TwoFactorChallenge(Guid UserId, bool RememberMe, DateTime ExpiresAt, int Attempts);
}
