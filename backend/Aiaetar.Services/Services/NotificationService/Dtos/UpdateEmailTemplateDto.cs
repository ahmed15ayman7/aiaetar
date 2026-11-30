namespace Aiaetar.Services.Services.NotificationService.Dtos;

public class UpdateEmailTemplateDto
{
    public string SubjectAr { get; set; } = string.Empty;
    public string SubjectEn { get; set; } = string.Empty;
    public string BodyAr { get; set; } = string.Empty;
    public string BodyEn { get; set; } = string.Empty;

    // Required when the email has a button; ignored otherwise.
    public string? ButtonAr { get; set; }
    public string? ButtonEn { get; set; }
}
