namespace Aiaetar.Services.Helper;

// Only the codes produced outside a feature's own guard clauses. A feature's ErrorCode is its resource key
// (e.g. "Certificate.NotFound"), passed explicitly at the call site — see CLAUDE.md Architecture rule 10.
public static class ErrorCodes
{
    public const string ValidationFailed = "Validation.Failed";
    public const string ServerError = "Server.Error";
    public const string ResourceNotFound = "Resource.NotFound";
    public const string Unauthorized = "Auth.Unauthorized";
    public const string Forbidden = "Auth.Forbidden";
    public const string RateLimitExceeded = "RateLimit.Exceeded";
}
