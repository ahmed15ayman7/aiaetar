namespace Aiaetar.Services.Services.PasskeyService.Dtos;

// What the browser passes to navigator.credentials: Options is the WebAuthn options JSON, RequestId names the
// server-side state the answer is checked against (five minutes, single use).
public class PasskeyOptionsDto
{
    public string RequestId { get; set; } = string.Empty;
    public string Options { get; set; } = string.Empty;
}
