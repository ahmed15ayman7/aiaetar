namespace Aiaetar.Services.Services.IntegrationService.Webhooks;

// The events a party can subscribe to. A name here is the string that goes out in the payload and in the
// X-Aiaetar-Event header, so it is part of the partner contract: rename one and every subscription breaks.
public static class WebhookEvents
{
    public const string CertificateIssued = "certificate.issued";
    public const string CertificateRevoked = "certificate.revoked";
    public const string EnrollmentCompleted = "enrollment.completed";

    public static readonly IReadOnlyList<string> All = [CertificateIssued, CertificateRevoked, EnrollmentCompleted];

    public static bool IsKnown(string? type) => type is not null && All.Contains(type);
}
