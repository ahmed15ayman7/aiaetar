using Microsoft.AspNetCore.Identity;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// A staff account. Its permissions = its role template's permissions, plus per-user grants, minus per-user denials.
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

    // Links the account to the person registry once the People feature exists; null until then.
    public Guid? PersonId { get; set; }

    public DateTime? LastLoginAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<UserRole> UserRoles { get; set; } = [];
    public ICollection<UserPermission> Permissions { get; set; } = [];
}
