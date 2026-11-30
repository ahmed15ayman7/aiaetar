using Aiaetar.Services.Helper;

namespace Aiaetar.Services.Services.StepUpService;

// Scope: approving, revoking, confirming payments and exporting each ask for the 2FA code again, on top of a
// multi-factor session — the cost of letting a session last a full day.
public interface IStepUpService
{
    // Ok when the code is the user's current authenticator code; a failure result otherwise, ready to return.
    Task<ServiceResult> VerifyAsync(Guid userId, string? code);
}
