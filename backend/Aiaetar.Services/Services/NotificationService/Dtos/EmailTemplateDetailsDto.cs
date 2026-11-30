namespace Aiaetar.Services.Services.NotificationService.Dtos;

public class EmailTemplateDetailsDto
{
    public required string Key { get; set; }
    public required string Name { get; set; }
    public required string SubjectAr { get; set; }
    public required string SubjectEn { get; set; }
    public required string BodyAr { get; set; }
    public required string BodyEn { get; set; }
    public string? ButtonAr { get; set; }
    public string? ButtonEn { get; set; }

    // Whether this email has a button; its link is fixed by the system.
    public bool HasButton { get; set; }

    // Skipped for trainees who unsubscribed.
    public bool OptOutApplies { get; set; }
    public bool IsCustomized { get; set; }
    public required IReadOnlyList<EmailTemplateVariableDto> Variables { get; set; }
    public DateTime UpdatedAt { get; set; }
}
