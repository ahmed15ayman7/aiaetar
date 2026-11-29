namespace Aiaetar.Services.Services.AuthService.Dtos;

public class TwoFactorSetupDto
{
    // For manual entry, grouped in fours.
    public required string SharedKey { get; set; }

    // otpauth:// URI the client renders as a QR code.
    public required string AuthenticatorUri { get; set; }
}
