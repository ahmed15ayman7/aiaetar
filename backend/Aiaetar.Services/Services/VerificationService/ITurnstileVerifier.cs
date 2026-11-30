namespace Aiaetar.Services.Services.VerificationService;

// The human check (Cloudflare Turnstile) shown after repeated failed checks.
public interface ITurnstileVerifier
{
    bool IsEnabled { get; }

    Task<bool> VerifyAsync(string token, string? remoteIp, CancellationToken cancellationToken = default);
}
