using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// The certificate's history, from draft to revocation: append-only.
public class CertificateEvent
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid CertificateId { get; set; }
    public CertificateEventType Type { get; set; }
    public int? VersionNumber { get; set; }
    public Guid ActorId { get; set; }
    public string? Reason { get; set; }
    public string? Note { get; set; }
    public DateTime At { get; set; } = DateTime.UtcNow;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Certificate? Certificate { get; set; }
}
