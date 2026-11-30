namespace Aiaetar.Services.Services.NotificationService.Dtos;

// The send log ("سجل الإرسال"). From/To are whole days (UTC).
public class EmailMessageQueryDto
{
    public string? Status { get; set; }
    public string? TemplateKey { get; set; }
    public Guid? PersonId { get; set; }
    public Guid? UserId { get; set; }
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 50;
}
