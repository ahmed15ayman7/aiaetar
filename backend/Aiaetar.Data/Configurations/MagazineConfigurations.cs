using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class MagazineCategoryConfigurations : IEntityTypeConfiguration<MagazineCategory>
{
    public void Configure(EntityTypeBuilder<MagazineCategory> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Slug).HasMaxLength(64);
        builder.Property(x => x.Name).HasMaxLength(120);
        builder.Property(x => x.NameAr).HasMaxLength(120);
        builder.HasIndex(x => x.Slug).IsUnique().HasFilter("\"DeletedAt\" IS NULL");
        builder.HasIndex(x => x.Order);
    }
}

public class MagazineIssueConfigurations : IEntityTypeConfiguration<MagazineIssue>
{
    public void Configure(EntityTypeBuilder<MagazineIssue> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Title).HasMaxLength(200);
        builder.Property(x => x.TitleAr).HasMaxLength(200);
        builder.Property(x => x.CoverTopic).HasMaxLength(300);
        builder.Property(x => x.CoverTopicAr).HasMaxLength(300);

        builder.HasIndex(x => x.Number).IsUnique().HasFilter("\"DeletedAt\" IS NULL");
        builder.HasIndex(x => new { x.Year, x.Month }).IsUnique().HasFilter("\"DeletedAt\" IS NULL");
        builder.HasIndex(x => new { x.Status, x.PublishedAt });

        builder.HasMany(x => x.Pages)
            .WithOne(x => x.Issue)
            .HasForeignKey(x => x.IssueId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class MagazineIssuePageConfigurations : IEntityTypeConfiguration<MagazineIssuePage>
{
    public void Configure(EntityTypeBuilder<MagazineIssuePage> builder)
    {
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.IssueId, x.PageNumber }).IsUnique();
    }
}

public class MagazineArticleConfigurations : IEntityTypeConfiguration<MagazineArticle>
{
    public void Configure(EntityTypeBuilder<MagazineArticle> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Slug).HasMaxLength(160);
        builder.Property(x => x.Title).HasMaxLength(300);
        builder.Property(x => x.TitleAr).HasMaxLength(300);
        builder.Property(x => x.Author).HasMaxLength(200);
        builder.Property(x => x.Summary).HasMaxLength(1000);
        builder.Property(x => x.SummaryAr).HasMaxLength(1000);

        builder.HasIndex(x => x.Slug).IsUnique().HasFilter("\"DeletedAt\" IS NULL");
        builder.HasIndex(x => new { x.Status, x.PublishedAt });
        builder.HasIndex(x => x.CategoryId);

        builder.HasOne(x => x.Issue).WithMany(x => x.Articles).HasForeignKey(x => x.IssueId).OnDelete(DeleteBehavior.SetNull);
        builder.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.SetNull);
    }
}
