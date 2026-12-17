namespace Aiaetar.Services.Services.UserService.Dtos;

// List row.
public class UserProfileDto
{
    public Guid Id { get; set; }
    public required string FullName { get; set; }
    public required string Email { get; set; }
    public string? Role { get; set; }
    public string? RoleDisplayName { get; set; }
    public bool IsActive { get; set; }
    // False until the person opens the invitation and chooses a password: the row is a pending invitation.
    public bool HasPassword { get; set; }
    public bool TwoFactorEnabled { get; set; }
    public bool IsLockedOut { get; set; }
    public DateTime? LastLoginAt { get; set; }
}
