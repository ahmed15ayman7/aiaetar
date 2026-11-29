using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class UserPermissionConfigurations : IEntityTypeConfiguration<UserPermission>
{
    public void Configure(EntityTypeBuilder<UserPermission> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Permission).HasMaxLength(64);

        // One exception per permission per user.
        builder.HasIndex(x => new { x.UserId, x.Permission }).IsUnique();
    }
}
