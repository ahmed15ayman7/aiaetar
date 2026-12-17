namespace Aiaetar.Services.Services.PasskeyService.Dtos;

public class PasskeyDto
{
    // The credential id, base64url: what removing it names.
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
