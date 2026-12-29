namespace Aiaetar.Services.Services.AuthService.Dtos;

public class CurrentUserDto
{
    public Guid Id { get; set; }
    public required string Email { get; set; }
    public required string FullName { get; set; }
    public required string PreferredLanguage { get; set; }
    public string? Role { get; set; }
    public string? RoleDisplayName { get; set; }
    public bool TwoFactorEnabled { get; set; }
    public bool TwoFactorRequired { get; set; }
    public required IReadOnlyList<string> Permissions { get; set; }

    // Set for a facility's own account: it belongs in the facility portal, not the dashboard.
    public PortalInfoDto? Portal { get; set; }

    // A test database is configured: the admin shows its live/test switch.
    public bool TestEnvironmentAvailable { get; set; }
}

public class PortalInfoDto
{
    // False when the facility was retired: the account signs in but has nothing to open.
    public bool Open { get; set; }
    public required string Facility { get; set; }
    public string? Holding { get; set; }

    // GeneralManager, QualityManager, DepartmentHead or Employee.
    public required string Role { get; set; }
    public Guid? DepartmentId { get; set; }
    public string? Department { get; set; }

    // The portal sections open to this account.
    public required IReadOnlyList<string> Sections { get; set; }
}
