namespace Aiaetar.Services.Services.PortalService.Dtos;

public class FacilityAccountDto
{
    public Guid Id { get; set; }
    public required string Name { get; set; }
    public required string Email { get; set; }
    public string? JobTitle { get; set; }
    public required string Role { get; set; }
    public Guid? DepartmentId { get; set; }
    public string? Department { get; set; }
    public bool IsActive { get; set; }

    // No password chosen yet.
    public bool Invited { get; set; }
    public DateTime? LastLoginAt { get; set; }

    // The portal sections this account opens, and whether they are its own rather than its role's.
    public required IReadOnlyList<string> Sections { get; set; }
    public bool OwnSections { get; set; }
}

public class PortalAccessDto
{
    // QualityManager, DepartmentHead and Employee, each with the sections it opens. A general manager opens all of them.
    public Dictionary<string, List<string>> Roles { get; set; } = [];
}

public class SaveUserAccessDto
{
    // Null: back to what the account's role opens.
    public List<string>? Sections { get; set; }
}

public class CreateFacilityAccountDto
{
    public string Name { get; set; } = string.Empty;
    public string? NameAr { get; set; }
    public string Email { get; set; } = string.Empty;
    public string? JobTitle { get; set; }

    // GeneralManager, QualityManager, DepartmentHead or Employee.
    public string Role { get; set; } = string.Empty;

    // Required for a department head.
    public Guid? DepartmentId { get; set; }

    // The language of the invitation and the first sign-in.
    public string PreferredLanguage { get; set; } = "ar";
}

public class UpdateFacilityAccountDto
{
    public string Role { get; set; } = string.Empty;
    public Guid? DepartmentId { get; set; }
    public string? JobTitle { get; set; }
    public bool IsActive { get; set; }
}

public class FacilityDepartmentDto
{
    public Guid Id { get; set; }
    public required string Name { get; set; }
}

public class SaveFacilityDepartmentDto
{
    public string Name { get; set; } = string.Empty;
    public string? NameAr { get; set; }
}
