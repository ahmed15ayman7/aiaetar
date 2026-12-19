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

    // A test database is configured: the admin shows its live/test switch.
    public bool TestEnvironmentAvailable { get; set; }
}
