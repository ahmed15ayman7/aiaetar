using Microsoft.EntityFrameworkCore;

namespace Aiaetar.Data.Contexts;

public class AiaetarDbContext(DbContextOptions<AiaetarDbContext> options) : DbContext(options)
{
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AiaetarDbContext).Assembly);
    }
}
