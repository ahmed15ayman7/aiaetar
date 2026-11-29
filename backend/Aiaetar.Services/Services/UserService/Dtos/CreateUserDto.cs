namespace Aiaetar.Services.Services.UserService.Dtos;

public class CreateUserDto
{
    public string Email { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string? FullNameAr { get; set; }
    public string Role { get; set; } = string.Empty;
    public string PreferredLanguage { get; set; } = "ar";

    // Temporary: replaced by an invitation email once the Notifications feature exists.
    public string Password { get; set; } = string.Empty;
}
