using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class ExpenseConfigurations : IEntityTypeConfiguration<Expense>
{
    public void Configure(EntityTypeBuilder<Expense> builder)
    {
        builder.ToTable("Expenses");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Reference).HasMaxLength(32);
        builder.HasIndex(x => x.Reference).IsUnique();
        builder.Property(x => x.Category).HasConversion<string>().HasMaxLength(24);
        builder.Property(x => x.Description).HasMaxLength(500);
        // Money in EGP: two decimals, never a float.
        builder.Property(x => x.Amount).HasPrecision(18, 2);
        builder.Property(x => x.RowVersion).IsRowVersion();
        // The register is read newest due date first, filtered by category.
        builder.HasIndex(x => new { x.DueAt, x.Category });
    }
}

public class ExpenseSerialCounterConfigurations : IEntityTypeConfiguration<ExpenseSerialCounter>
{
    public void Configure(EntityTypeBuilder<ExpenseSerialCounter> builder)
    {
        builder.ToTable("ExpenseSerialCounters");
        builder.HasKey(x => x.Year);
    }
}
