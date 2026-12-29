namespace Aiaetar.Data.Entities;

// The holding company a facility belongs to. Only the link for now: a holding's own dashboard comes later.
public class Holding
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public required string Name { get; set; }
    public string? NameAr { get; set; }

    // Printed beside the facility's own logo on its reports.
    public Guid? LogoFileId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
