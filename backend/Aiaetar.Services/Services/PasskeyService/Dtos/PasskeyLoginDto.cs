namespace Aiaetar.Services.Services.PasskeyService.Dtos;

public class PasskeyLoginDto
{
    public string RequestId { get; set; } = string.Empty;
    public string Credential { get; set; } = string.Empty;
    public bool RememberMe { get; set; }
}
