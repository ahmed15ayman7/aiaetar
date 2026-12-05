namespace Aiaetar.Data.Auditing;

// Work a person started but a background job carries out (a confirmed bulk issue) is still theirs in the trail:
// the job sets this in its own scope, and the audit context falls back to it when there is no request.
public sealed class BackgroundAuditActor
{
    public Guid? ActorId { get; set; }
    public string? OperationId { get; set; }
}
