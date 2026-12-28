namespace Aiaetar.Data.Entities;

// A department inside one facility: findings are assigned to it and its head sees only its data in the portal.
public class FacilityDepartment
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid FacilityId { get; set; }

    public required string Name { get; set; }
    public string? NameAr { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Facility? Facility { get; set; }
}
