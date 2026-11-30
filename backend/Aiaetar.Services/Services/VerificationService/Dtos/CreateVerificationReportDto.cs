namespace Aiaetar.Services.Services.VerificationService.Dtos;

// "بلّغ المعهد", sent as a multipart form; the file part ("file") is optional.
public class CreateVerificationReportDto
{
    public string Name { get; set; } = string.Empty;
    public string? Organization { get; set; }
    public string Email { get; set; } = string.Empty;
    public string Note { get; set; } = string.Empty;

    // The serial or code they tried.
    public string? TriedValue { get; set; }
}
