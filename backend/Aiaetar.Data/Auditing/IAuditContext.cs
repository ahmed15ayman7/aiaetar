namespace Aiaetar.Data.Auditing;

// Who is making the change, for the audit trail. The API fills it from the request; with no request (background
// jobs, startup) everything is null and the entry reads as the system.
public interface IAuditContext
{
    Guid? ActorId { get; }
    string? IpAddress { get; }
    string? OperationId { get; }
}
