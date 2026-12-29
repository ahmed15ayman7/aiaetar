using Microsoft.AspNetCore.Identity;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// An account: the institute's staff, or a facility's own person (FacilityId set), who only ever reaches the portal and
// holds no permission. A staff account's permissions = its role template's permissions, plus per-user grants, minus per-user denials.
public class User : IdentityUser<Guid>
{
    public User()
    {
        Id = Guid.CreateVersion7();
        SecurityStamp = Guid.NewGuid().ToString();
    }

    public required string FullName { get; set; }
    public string? FullNameAr { get; set; }

    public PreferredLanguage PreferredLanguage { get; set; } = PreferredLanguage.Ar;
    public bool IsActive { get; set; } = true;

    // The staff member's record in the person registry (scope data model: User → Person, one to one). Nothing sets it
    // yet: linking accounts to people has no screen or endpoint so far.
    public Guid? PersonId { get; set; }

    // Set together, for a facility's own account only. The facility never changes afterwards.
    public Guid? FacilityId { get; set; }
    public FacilityRole? FacilityRole { get; set; }
    // The one department a head sees; for the others it only says where they work.
    public Guid? DepartmentId { get; set; }
    public string? JobTitle { get; set; }
    // The portal sections this person opens, when their general manager set them apart from their role's. Null: the role's.
    public List<string>? PortalSections { get; set; }

    public DateTime? LastLoginAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Facility? Facility { get; set; }
    public FacilityDepartment? Department { get; set; }
    public ICollection<UserRole> UserRoles { get; set; } = [];
    public ICollection<UserPermission> Permissions { get; set; } = [];
}
