using System.Linq.Expressions;
using System.Reflection;

using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

using Aiaetar.Data.Auditing;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Security;

namespace Aiaetar.Data.Contexts;

public class AiaetarDbContext(DbContextOptions<AiaetarDbContext> options, IFieldEncryptor fieldEncryptor, IAuditContext auditContext)
    : IdentityDbContext<User, Role, Guid, IdentityUserClaim<Guid>, UserRole, IdentityUserLogin<Guid>,
        IdentityRoleClaim<Guid>, IdentityUserToken<Guid>, IdentityUserPasskey<Guid>>(options)
{
    public DbSet<Person> People => Set<Person>();
    public DbSet<Facility> Facilities => Set<Facility>();
    public DbSet<Badge> Badges => Set<Badge>();
    public DbSet<BadgeCondition> BadgeConditions => Set<BadgeCondition>();
    public DbSet<BadgeSerialCounter> BadgeSerialCounters => Set<BadgeSerialCounter>();
    public DbSet<FacilityAssessment> FacilityAssessments => Set<FacilityAssessment>();
    public DbSet<ReadinessMeasurement> ReadinessMeasurements => Set<ReadinessMeasurement>();
    public DbSet<QualityFinding> QualityFindings => Set<QualityFinding>();
    public DbSet<Document> Documents => Set<Document>();
    public DbSet<DocumentSerialCounter> DocumentSerialCounters => Set<DocumentSerialCounter>();
    public DbSet<MagazineCategory> MagazineCategories => Set<MagazineCategory>();
    public DbSet<MagazineIssue> MagazineIssues => Set<MagazineIssue>();
    public DbSet<MagazineIssuePage> MagazineIssuePages => Set<MagazineIssuePage>();
    public DbSet<MagazineArticle> MagazineArticles => Set<MagazineArticle>();
    public DbSet<MagazineSubmission> MagazineSubmissions => Set<MagazineSubmission>();
    public DbSet<MagazineSubmissionVersion> MagazineSubmissionVersions => Set<MagazineSubmissionVersion>();
    public DbSet<MagazineSubmissionEvent> MagazineSubmissionEvents => Set<MagazineSubmissionEvent>();
    public DbSet<MagazineSubscriber> MagazineSubscribers => Set<MagazineSubscriber>();
    public DbSet<MagazineMetric> MagazineMetrics => Set<MagazineMetric>();
    public DbSet<PersonRole> PersonRoles => Set<PersonRole>();
    public DbSet<TrainingProgram> Programs => Set<TrainingProgram>();
    public DbSet<ProgramModule> ProgramModules => Set<ProgramModule>();
    public DbSet<Cohort> Cohorts => Set<Cohort>();
    public DbSet<CohortTrainer> CohortTrainers => Set<CohortTrainer>();
    public DbSet<Enrollment> Enrollments => Set<Enrollment>();
    public DbSet<CertificateTemplate> CertificateTemplates => Set<CertificateTemplate>();
    public DbSet<Certificate> Certificates => Set<Certificate>();
    public DbSet<CertificateVersion> CertificateVersions => Set<CertificateVersion>();
    public DbSet<CertificateEvent> CertificateEvents => Set<CertificateEvent>();
    public DbSet<CertificateSerialCounter> CertificateSerialCounters => Set<CertificateSerialCounter>();
    public DbSet<ApprovalDelegation> ApprovalDelegations => Set<ApprovalDelegation>();
    public DbSet<StoredFile> Files => Set<StoredFile>();
    public DbSet<UserPermission> UserPermissions => Set<UserPermission>();
    public DbSet<UserSession> UserSessions => Set<UserSession>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<VerificationAttempt> VerificationAttempts => Set<VerificationAttempt>();
    public DbSet<VerificationReport> VerificationReports => Set<VerificationReport>();
    public DbSet<EmailTemplate> EmailTemplates => Set<EmailTemplate>();
    public DbSet<EmailMessage> EmailMessages => Set<EmailMessage>();
    public DbSet<InAppNotification> InAppNotifications => Set<InAppNotification>();
    public DbSet<AuditEntry> AuditEntries => Set<AuditEntry>();
    public DbSet<SystemSetting> SystemSettings => Set<SystemSetting>();
    public DbSet<Expense> Expenses => Set<Expense>();
    public DbSet<ExpenseSerialCounter> ExpenseSerialCounters => Set<ExpenseSerialCounter>();
    public DbSet<LibraryItem> LibraryItems => Set<LibraryItem>();
    public DbSet<TrainerProfile> TrainerProfiles => Set<TrainerProfile>();
    public DbSet<TeamMemberProfile> TeamMemberProfiles => Set<TeamMemberProfile>();
    public DbSet<KnowledgeEntry> KnowledgeEntries => Set<KnowledgeEntry>();
    public DbSet<Holding> Holdings => Set<Holding>();
    public DbSet<FacilityDepartment> FacilityDepartments => Set<FacilityDepartment>();
    public DbSet<FacilityRequest> FacilityRequests => Set<FacilityRequest>();
    public DbSet<FacilityActivity> FacilityActivities => Set<FacilityActivity>();
    public DbSet<FacilityManual> FacilityManuals => Set<FacilityManual>();
    public DbSet<FacilityManualPage> FacilityManualPages => Set<FacilityManualPage>();
    public DbSet<UnansweredQuestion> UnansweredQuestions => Set<UnansweredQuestion>();
    public DbSet<BulkIssueJob> BulkIssueJobs => Set<BulkIssueJob>();
    public DbSet<BulkIssueRow> BulkIssueRows => Set<BulkIssueRow>();
    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();
    public DbSet<RegistrationPage> RegistrationPages => Set<RegistrationPage>();
    public DbSet<Registration> Registrations => Set<Registration>();

    // Integrations: the parties that call the system with a key, the keys themselves, and the webhooks they receive.
    public DbSet<ApiClient> ApiClients => Set<ApiClient>();
    public DbSet<ApiKey> ApiKeys => Set<ApiKey>();
    public DbSet<WebhookEndpoint> WebhookEndpoints => Set<WebhookEndpoint>();
    public DbSet<WebhookDelivery> WebhookDeliveries => Set<WebhookDelivery>();

    // Every SaveChanges records what it changed, whoever built the options (the API, the tests, dotnet ef).
    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder) =>
        optionsBuilder.AddInterceptors(new AuditInterceptor(auditContext));

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AiaetarDbContext).Assembly);
        ApplyClientGeneratedKeys(modelBuilder);
        ApplyEncryption(modelBuilder);
        ApplySoftDeleteFilters(modelBuilder);
    }

    // A record in the recycle bin is hidden from every query; the bin reads it with IgnoreQueryFilters.
    private static void ApplySoftDeleteFilters(ModelBuilder modelBuilder)
    {
        foreach (var entity in modelBuilder.Model.GetEntityTypes().Where(e => typeof(ISoftDeletable).IsAssignableFrom(e.ClrType)))
        {
            var x = Expression.Parameter(entity.ClrType, "x");
            var notDeleted = Expression.Equal(Expression.Property(x, nameof(ISoftDeletable.DeletedAt)), Expression.Constant(null, typeof(DateTime?)));
            entity.SetQueryFilter(Expression.Lambda(notDeleted, x));
        }
    }

    // Every Guid key is a UUID v7 set in code when the entity is constructed. Telling EF it never generates them
    // means a new child added to a loaded entity's collection is saved as an INSERT; otherwise EF sees a key that's
    // already set and issues an UPDATE for a row that doesn't exist.
    private static void ApplyClientGeneratedKeys(ModelBuilder modelBuilder)
    {
        foreach (var entity in modelBuilder.Model.GetEntityTypes())
        {
            var key = entity.FindPrimaryKey();
            if (key is { Properties: [{ ClrType: var type } single] } && type == typeof(Guid))
                single.ValueGenerated = Microsoft.EntityFrameworkCore.Metadata.ValueGenerated.Never;
        }
    }

    // Every [Encrypted] string property is stored through the AES-GCM converter.
    private void ApplyEncryption(ModelBuilder modelBuilder)
    {
        var converter = new EncryptedStringConverter(fieldEncryptor);
        foreach (var entity in modelBuilder.Model.GetEntityTypes())
        {
            foreach (var property in entity.GetProperties())
            {
                if (property.PropertyInfo?.GetCustomAttribute<EncryptedAttribute>() is not null)
                    property.SetValueConverter(converter);
            }
        }
    }
}
