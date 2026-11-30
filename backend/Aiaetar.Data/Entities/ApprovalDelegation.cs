namespace Aiaetar.Data.Entities;

// The CEO lends certificate approval to someone for a period; it ends by itself (scope). Approvals made under it
// are recorded as the delegate's, on behalf of the delegator.
public class ApprovalDelegation
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid DelegatorId { get; set; }
    public Guid DelegateId { get; set; }
    public DateTime StartsAt { get; set; }
    public DateTime EndsAt { get; set; }
    public DateTime? RevokedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public User? Delegator { get; set; }
    public User? Delegate { get; set; }
}
