namespace Aiaetar.Services.Services.NotificationService.Dtos;

// The email as it would look, filled with sample values.
public class EmailPreviewDto
{
    public required string Subject { get; set; }
    public required string Html { get; set; }
    public required string Text { get; set; }
}
