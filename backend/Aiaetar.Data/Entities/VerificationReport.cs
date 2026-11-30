using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// "بلّغ المعهد": someone on the verification page reports a certificate that didn't verify. Seen by the CEO and
// the quality manager.
public class VerificationReport
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    [MaxLength(200)]
    public required string Name { get; set; }

    [MaxLength(200)]
    public string? Organization { get; set; }

    [MaxLength(200)]
    public required string Email { get; set; }

    [MaxLength(2000)]
    public required string Note { get; set; }

    // The serial or code they tried.
    [MaxLength(64)]
    public string? TriedValue { get; set; }

    // The file they had (a PDF or a photo of the certificate), if they attached it.
    public Guid? FileId { get; set; }

    public VerificationReportStatus Status { get; set; } = VerificationReportStatus.New;

    [MaxLength(64)]
    public string? IpMasked { get; set; }

    public Guid? ReviewedById { get; set; }
    public DateTime? ReviewedAt { get; set; }

    [MaxLength(1000)]
    public string? ReviewNote { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
