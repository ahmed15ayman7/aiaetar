using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

public class PersonRole
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid PersonId { get; set; }
    public PersonRoleType Role { get; set; }

    // Trainer profile; empty for other roles.
    public string? Specialty { get; set; }
    public string? SpecialtyAr { get; set; }
    public string? Bio { get; set; }
    public string? BioAr { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Person? Person { get; set; }
}
