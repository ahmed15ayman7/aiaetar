namespace Aiaetar.Services.Services.UserService.Dtos;

public class CreateUserDto
{
    public string Email { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string? FullNameAr { get; set; }
    public string Role { get; set; } = string.Empty;
    public string PreferredLanguage { get; set; } = "ar";

    // Normally empty: the new user gets an invitation email to choose their own password (link valid 48 hours).
    // A password set here is for a user who can't receive email yet; they should change it at first sign-in.
    public string? Password { get; set; }
}
