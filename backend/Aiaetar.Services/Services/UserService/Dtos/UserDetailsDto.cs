namespace Aiaetar.Services.Services.UserService.Dtos;

public class UserDetailsDto
{
    public Guid Id { get; set; }
    public required string Email { get; set; }

    // Both names, because this screen edits them; every other response resolves to one.
    public required string FullName { get; set; }
    public string? FullNameAr { get; set; }

    public required string PreferredLanguage { get; set; }
    public string? Role { get; set; }
    public string? RoleDisplayName { get; set; }
    public bool IsActive { get; set; }
    public bool TwoFactorEnabled { get; set; }
    public bool TwoFactorRequired { get; set; }
    public bool IsLockedOut { get; set; }
    public DateTime? LastLoginAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public required IReadOnlyList<string> Grants { get; set; }
    public required IReadOnlyList<string> Denials { get; set; }
    public required IReadOnlyList<string> EffectivePermissions { get; set; }
}
