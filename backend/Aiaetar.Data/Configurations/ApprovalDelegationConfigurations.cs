using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class ApprovalDelegationConfigurations : IEntityTypeConfiguration<ApprovalDelegation>
{
    public void Configure(EntityTypeBuilder<ApprovalDelegation> builder)
    {
        builder.HasKey(x => x.Id);

        // A delegate's live delegations, checked on every permission load.
        builder.HasIndex(x => new { x.DelegateId, x.EndsAt });

        builder.HasOne(x => x.Delegator).WithMany().HasForeignKey(x => x.DelegatorId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Delegate).WithMany().HasForeignKey(x => x.DelegateId).OnDelete(DeleteBehavior.Restrict);
    }
}
