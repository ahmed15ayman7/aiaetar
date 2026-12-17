using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Data.Entities;

// An outside party that talks to the system with its own key: a facility, the LMS, a payment gateway. It exists so a
// key belongs to something with a name a person recognises, and so stopping a party's access is one action instead of
// hunting every key it was given.
public class ApiClient
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    [MaxLength(120)]
    public required string Name { get; set; }

    [MaxLength(120)]
    public required string NameAr { get; set; }

    [MaxLength(200)]
    public string? ContactEmail { get; set; }

    [MaxLength(1000)]
    public string? Notes { get; set; }

    // A retired party keeps its keys and its delivery history for the record; nothing it holds works any more.
    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; }
    public Guid? CreatedByUserId { get; set; }
    public DateTime UpdatedAt { get; set; }
}
