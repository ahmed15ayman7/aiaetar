namespace Aiaetar.Services.Services.VerificationService.Dtos;

// Who is checking, from the request: for the log (masked), the failure counter, and the human check.
public sealed record VerificationContext(string? IpAddress, string? UserAgent, string? ChallengeToken);
