namespace Aiaetar.Services.Services.AuthService.Dtos;

// The authenticator app's current code, or one of the recovery codes when the phone is gone.
public class ResetTwoFactorDto
{
    public string Code { get; set; } = string.Empty;
}
