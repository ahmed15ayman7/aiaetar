namespace Aiaetar.Services.Services.AuditService.Dtos;

public class AuditEntryDto
{
    public Guid Id { get; set; }
    public DateTime At { get; set; }
    public Guid? ActorId { get; set; }

    // In the request's language; null for the system or an anonymous caller.
    public string? ActorName { get; set; }
    public string? IpAddress { get; set; }
    public string? OperationId { get; set; }
    public required string Action { get; set; }
    public required string Entity { get; set; }
    public string? EntityId { get; set; }

    // Field → [before, after]; sensitive values arrive masked.
    public required IReadOnlyDictionary<string, string?[]> Changes { get; set; }
}
