namespace Aiaetar.Services.Services.UserService.Dtos;

public class UpdateUserDto
{
    public string FullName { get; set; } = string.Empty;
    public string? FullNameAr { get; set; }
    public string Role { get; set; } = string.Empty;
    public string PreferredLanguage { get; set; } = "ar";
    public bool IsActive { get; set; } = true;
}
