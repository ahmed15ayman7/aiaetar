using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// Something a facility asked the institute for from its portal. Title and details are what the facility typed, in
// whichever language it wrote them.
public class FacilityRequest
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid FacilityId { get; set; }

    // "REQ-2026-0007". Unique.
    [MaxLength(32)]
    public required string Number { get; set; }

    public FacilityRequestKind Kind { get; set; }
    public FacilityRequestStatus Status { get; set; } = FacilityRequestStatus.Received;

    public required string Title { get; set; }
    public string? Details { get; set; }

    // The institute's answer.
    public string? Reply { get; set; }

    public Guid CreatedById { get; set; }
    public Guid? HandledById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ConcurrencyCheck]
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    public Facility? Facility { get; set; }
}
