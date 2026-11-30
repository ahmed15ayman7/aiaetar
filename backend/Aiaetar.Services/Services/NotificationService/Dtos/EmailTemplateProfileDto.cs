namespace Aiaetar.Services.Services.NotificationService.Dtos;

public class EmailTemplateProfileDto
{
    public required string Key { get; set; }

    // In the request's language.
    public required string Name { get; set; }
    public bool IsCustomized { get; set; }
    public DateTime UpdatedAt { get; set; }
}
