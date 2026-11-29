using Microsoft.AspNetCore.Identity;

namespace Aiaetar.Data.Entities;

// A role template (ceo, certificates_officer, ...). Which permissions each template carries is defined in code
// (Aiaetar.Services/Authorization/RoleTemplates.cs), so this row only names it.
public class Role : IdentityRole<Guid>
{
    public Role()
    {
        Id = Guid.CreateVersion7();
    }

    public required string DisplayName { get; set; }
    public string? DisplayNameAr { get; set; }

    public ICollection<UserRole> UserRoles { get; set; } = [];
}
