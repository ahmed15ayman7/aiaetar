namespace Aiaetar.Services.Services.AuthService.Dtos;

// From the link in the invitation or password-reset email: /set-password or /reset-password?user=…&token=…
public class ResetPasswordDto
{
    public Guid UserId { get; set; }
    public string Token { get; set; } = string.Empty;
    public string NewPassword { get; set; } = string.Empty;
}
