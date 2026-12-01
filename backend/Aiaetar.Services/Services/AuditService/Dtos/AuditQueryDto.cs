namespace Aiaetar.Services.Services.AuditService.Dtos;

// The audit page's filters (scope: user, action, entity, period). Entity + EntityId is a record's own "السجل" tab;
// OperationId shows everything one request did (a bulk action). From/To are whole days (UTC).
public class AuditQueryDto
{
    public Guid? ActorId { get; set; }
    public string? Action { get; set; }
    public string? Entity { get; set; }
    public string? EntityId { get; set; }
    public string? OperationId { get; set; }
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 50;
}
