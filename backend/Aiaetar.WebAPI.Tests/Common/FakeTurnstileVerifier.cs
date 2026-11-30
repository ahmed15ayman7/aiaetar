using Aiaetar.Services.Services.VerificationService;

namespace Aiaetar.WebAPI.Tests.Common;

// Off by default, like an environment without a Turnstile secret. A test turns it on to exercise the human check;
// the token "passed" is the one a real widget would have produced.
public sealed class FakeTurnstileVerifier : ITurnstileVerifier
{
    public const string PassingToken = "passed";

    public bool IsEnabled { get; set; }

    public Task<bool> VerifyAsync(string token, string? remoteIp, CancellationToken cancellationToken = default) =>
        Task.FromResult(token == PassingToken);
}
