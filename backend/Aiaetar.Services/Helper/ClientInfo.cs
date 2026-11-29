namespace Aiaetar.Services.Helper;

// Where a request came from, recorded on the session it opens. Filled by the controller from HttpContext.
public sealed record ClientInfo(string? IpAddress, string? UserAgent);
