namespace Aiaetar.Data.Entities;

// A per-user exception on top of the role template: IsGranted = true adds the permission, false removes it.
public class UserPermission
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid UserId { get; set; }
    public required string Permission { get; set; }
    public bool IsGranted { get; set; }
    public Guid? ChangedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public User? User { get; set; }
}
