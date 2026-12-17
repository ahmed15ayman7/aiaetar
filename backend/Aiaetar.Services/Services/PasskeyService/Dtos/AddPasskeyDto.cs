namespace Aiaetar.Services.Services.PasskeyService.Dtos;

public class AddPasskeyDto
{
    public string RequestId { get; set; } = string.Empty;

    // The browser's PublicKeyCredential, as JSON.
    public string Credential { get; set; } = string.Empty;

    // A label the user recognises it by ("My phone").
    public string Name { get; set; } = string.Empty;

    // Asked again so a session left open can't add a way back in.
    public string CurrentPassword { get; set; } = string.Empty;
}
