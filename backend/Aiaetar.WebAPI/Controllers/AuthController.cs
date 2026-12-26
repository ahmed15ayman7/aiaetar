using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

using Asp.Versioning;

using Aiaetar.Services.Services.AuthService;
using Aiaetar.Services.Services.AuthService.Dtos;
using Aiaetar.Services.Services.PasskeyService;
using Aiaetar.Services.Services.PasskeyService.Dtos;
using Aiaetar.Services.Services.StepUpService;
using Aiaetar.Services.Services.StepUpService.Dtos;
using Aiaetar.WebAPI.Extensions;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

[ApiController]
[LiveData]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/auth")]
public class AuthController(IAuthService authService, IPasskeyService passkeyService, IStepUpService stepUpService) : ControllerBase
{
    // Public: this is how a caller gets a token in the first place.
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status423Locked)]
    public async Task<IActionResult> Login([FromBody] LoginDto dto) =>
        new ResultActionResult<LoginResultDto>(await authService.LoginAsync(dto, HttpContext.GetClientInfo()));

    // Public: the second login step, authorized by the challenge token from /login instead of a JWT.
    [HttpPost("login/2fa")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> LoginTwoFactor([FromBody] TwoFactorLoginDto dto) =>
        new ResultActionResult<LoginResultDto>(await authService.CompleteTwoFactorLoginAsync(dto, HttpContext.GetClientInfo()));

    // Public: the options a browser needs to offer the passkeys it holds for this site.
    [HttpPost("login/passkey/options")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> PasskeyLoginOptions() =>
        new ResultActionResult<PasskeyOptionsDto>(await passkeyService.BeginSignInAsync());

    // Public: the browser's signed answer is the credential.
    [HttpPost("login/passkey")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> PasskeyLogin([FromBody] PasskeyLoginDto dto) =>
        new ResultActionResult<LoginResultDto>(await authService.CompletePasskeyLoginAsync(dto, HttpContext.GetClientInfo()));

    // Confirms a sensitive action with a passkey instead of the 2FA code; the options come from login/passkey/options.
    [HttpPost("step-up/passkey")]
    [Authorize]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> StepUpPasskey([FromBody] PasskeyLoginDto dto) =>
        new ResultActionResult<StepUpCodeDto>(await stepUpService.VerifyPasskeyAsync(User.GetUserId(), dto));

    [HttpGet("passkeys")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Passkeys() =>
        new ResultActionResult<List<PasskeyDto>>(await passkeyService.GetAllAsync(User.GetUserId()));

    [HttpPost("passkeys/options")]
    [Authorize]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> PasskeyOptions() =>
        new ResultActionResult<PasskeyOptionsDto>(await passkeyService.BeginAddAsync(User.GetUserId()));

    [HttpPost("passkeys")]
    [Authorize]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> AddPasskey([FromBody] AddPasskeyDto dto) =>
        new ResultActionResult<List<PasskeyDto>>(await passkeyService.AddAsync(User.GetUserId(), dto));

    [HttpDelete("passkeys/{id}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RemovePasskey(string id) =>
        new ResultActionResult<List<PasskeyDto>>(await passkeyService.RemoveAsync(User.GetUserId(), id));

    // Public: someone who forgot their password can't sign in. Always the same answer, under the auth rate limit.
    [HttpPost("forgot-password")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordDto dto) =>
        new ResultActionResult(await authService.ForgotPasswordAsync(dto));

    // Public: the emailed token (invitation or reset; 48 hours, single use) is the credential.
    [HttpPost("reset-password")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordDto dto) =>
        new ResultActionResult(await authService.ResetPasswordAsync(dto));

    // Public: pressed from a security alert email, possibly while someone else holds the account. The signed token
    // in the email is the credential, and all it can do is end that account's sessions.
    [HttpPost("not-me")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> NotMe([FromBody] NotMeDto dto) =>
        new ResultActionResult(await authService.NotMeAsync(dto));

    // Public: the access token has expired by the time this is called; the refresh token is the credential.
    [HttpPost("refresh")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Refresh([FromBody] RefreshTokenDto dto) =>
        new ResultActionResult<TokenPairDto>(await authService.RefreshAsync(dto));

    // Public: signing out must work even after the access token has expired.
    [HttpPost("logout")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Logout([FromBody] RefreshTokenDto dto) =>
        new ResultActionResult(await authService.LogoutAsync(dto));

    [HttpGet("me")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Me() =>
        new ResultActionResult<CurrentUserDto>(await authService.GetCurrentUserAsync(User.GetUserId()));

    [HttpPost("change-password")]
    [Authorize]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto dto) =>
        new ResultActionResult(await authService.ChangePasswordAsync(User.GetUserId(), User.GetSessionId(), dto));

    [HttpGet("2fa/setup")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> TwoFactorSetup() =>
        new ResultActionResult<TwoFactorSetupDto>(await authService.GetTwoFactorSetupAsync(User.GetUserId()));

    [HttpPost("2fa/enable")]
    [Authorize]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> EnableTwoFactor([FromBody] TwoFactorCodeDto dto) =>
        new ResultActionResult<TwoFactorEnabledDto>(await authService.EnableTwoFactorAsync(
            User.GetUserId(), User.GetSessionId(), dto, HttpContext.GetClientInfo()));

    [HttpPost("2fa/disable")]
    [Authorize]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> DisableTwoFactor([FromBody] TwoFactorCodeDto dto) =>
        new ResultActionResult(await authService.DisableTwoFactorAsync(User.GetUserId(), User.GetSessionId(), dto));

    [HttpPost("2fa/reset")]
    [Authorize]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ResetTwoFactor([FromBody] ResetTwoFactorDto dto) =>
        new ResultActionResult(await authService.ResetTwoFactorAsync(User.GetUserId(), User.GetSessionId(), dto));

    [HttpPost("2fa/recovery-codes")]
    [Authorize]
    [EnableRateLimiting(RateLimitingExtension.AuthPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> RegenerateRecoveryCodes([FromBody] TwoFactorCodeDto dto) =>
        new ResultActionResult<RecoveryCodesDto>(await authService.RegenerateRecoveryCodesAsync(User.GetUserId(), dto));

    [HttpGet("sessions")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Sessions() =>
        new ResultActionResult<IReadOnlyList<SessionDto>>(await authService.GetSessionsAsync(User.GetUserId(), User.GetSessionId()));

    [HttpDelete("sessions/{id:guid}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RevokeSession(Guid id) =>
        new ResultActionResult(await authService.RevokeSessionAsync(User.GetUserId(), id));

    [HttpDelete("sessions")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> RevokeOtherSessions() =>
        new ResultActionResult(await authService.RevokeOtherSessionsAsync(User.GetUserId(), User.GetSessionId()));
}
