using Aiaetar.Data.Entities;

namespace Aiaetar.Repository.Specifications.CertificateSpecifications;

public class ApprovalDelegationWithSpecs : BaseSpecification<ApprovalDelegation>
{
    // Not revoked and not yet ended: live now or starting later. Newest first.
    public ApprovalDelegationWithSpecs(DateTime now)
        : base(x => x.RevokedAt == null && x.EndsAt > now)
    {
        AddInclude(x => x.Delegate!);
        AddInclude(x => x.Delegator!);
        ApplyOrderByDescending(x => x.StartsAt);
    }

    // A delegate's delegations that are live now or start later: what the permission check and its cache need.
    public static ApprovalDelegationWithSpecs ForDelegate(Guid delegateId, DateTime now) =>
        new(delegateId, now);

    private ApprovalDelegationWithSpecs(Guid delegateId, DateTime now)
        : base(x => x.DelegateId == delegateId && x.RevokedAt == null && x.EndsAt > now)
    {
    }
}
