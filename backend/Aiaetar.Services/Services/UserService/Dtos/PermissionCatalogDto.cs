namespace Aiaetar.Services.Services.UserService.Dtos;

public class PermissionCatalogDto
{
    public required IReadOnlyList<PermissionItemDto> Permissions { get; set; }
    public required IReadOnlyList<RoleTemplateDto> Roles { get; set; }
}

public class PermissionItemDto
{
    public required string Code { get; set; }
    public required string Name { get; set; }
    public bool Sensitive { get; set; }
    public bool RequiresTwoFactor { get; set; }
}

public class RoleTemplateDto
{
    public required string Name { get; set; }
    public required string DisplayName { get; set; }
    public required IReadOnlyList<string> Permissions { get; set; }
}
