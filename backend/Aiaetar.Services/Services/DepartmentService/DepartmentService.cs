using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.AssessmentSpecifications;
using Aiaetar.Repository.Specifications.BadgeSpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Repository.Specifications.ProgramSpecifications;
using Aiaetar.Repository.Specifications.ReportSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AssessmentService;
using Aiaetar.Services.Services.DepartmentService.Dtos;

namespace Aiaetar.Services.Services.DepartmentService;

// The figures of the two department pages, each counted from the register that owns it.
// shortcut: counts in memory over two years of registrations; move to grouped queries past tens of thousands of rows.
public class DepartmentService(IUnitOfWork unitOfWork, TimeProvider timeProvider, ILogger<DepartmentService> logger) : IDepartmentService
{
    private const int LatestCount = 5;
    private const int UpcomingCount = 5;
    private const int WindowDays = 90;

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<QualityDepartmentDto>> GetQualityAsync()
    {
        logger.LogInformation("Reading the quality department's figures");
        var now = Now;
        var cairo = CairoTime.FromUtc(now);
        var today = DateOnly.FromDateTime(cairo);
        var firstMonth = new DateTime(cairo.Year, cairo.Month, 1).AddMonths(-5);

        var assessments = unitOfWork.Repository<FacilityAssessment, Guid>();
        var year = await assessments.ListAllWithSpecAsync(FacilityAssessmentWithSpecs.AuditedSinceOrOpen(new DateOnly(today.Year, 1, 1)));
        var latest = await assessments.ListAllWithSpecAsync(new FacilityAssessmentWithSpecs(
            new AssessmentListFilter(null, null, null), new PaginationSpecification { PageSize = LatestCount }));
        var findings = await unitOfWork.Repository<QualityFinding, Guid>()
            .ListAllWithSpecAsync(QualityFindingWithSpecs.OpenOrActiveSince(CairoTime.ToUtc(firstMonth)));
        var badges = await unitOfWork.Repository<Badge, Guid>().ListAllWithSpecAsync(BadgeWithSpecs.Active(now));
        var followUps = await unitOfWork.Repository<AssessmentFollowUp, Guid>().ListAllWithSpecAsync(new UpcomingFollowUpWithSpecs(UpcomingCount));

        var audited = year.Where(a => a.AuditDate.Year == today.Year).ToList();
        var open = findings.Where(f => f.Status != FindingStatus.Closed).ToList();
        var expiring = badges.Where(b => b.ExpiresAt <= now.AddDays(WindowDays)).ToList();
        var answers = latest.SelectMany(a => a.Items).Where(i => i.Result is not null).ToLookup(i => AssessmentCatalog.Items[i.Position - 1].Group, i => i.Result);

        return ServiceResult<QualityDepartmentDto>.Ok(new QualityDepartmentDto
        {
            QualifiedFacilities = badges.Select(b => b.FacilityId).Distinct().Count(),
            ActiveBadges = badges.Count,
            BadgesExpiringSoon = expiring.Count,
            AssessmentsThisYear = audited.Count,
            AssessmentsByMonth = Enumerable.Range(1, 12).Select(m => audited.Count(a => a.AuditDate.Month == m)).ToArray(),
            OpenAssessments = year.Count(a => a.Status != AssessmentStatus.Approved),
            OpenNonconformities = open.Count(f => f.Class is FindingClass.Major or FindingClass.Minor),
            OpenMajor = open.Count(f => f.Class == FindingClass.Major),
            OpenByClass = Enum.GetValues<FindingClass>().ToDictionary(c => c.ToString(), c => open.Count(f => f.Class == c)),
            FindingsByMonth = Enumerable.Range(0, 6).Select(firstMonth.AddMonths).Select(month => new FindingMonthDto
            {
                Month = month.ToString("yyyy-MM"),
                Opened = findings.Count(f => InMonth(f.CreatedAt, month)),
                Closed = findings.Count(f => f.ClosedAt is { } closed && InMonth(closed, month)),
            }).ToList(),
            Latest = latest.Select(a => a.ToProfileDto()).ToList(),
            Groups = AssessmentCatalog.Groups.Select((group, index) => new GroupResultDto
            {
                Name = LocalizedText.Pick(group.Name, group.NameAr),
                Met = answers[index].Count(r => r == ItemResult.Met),
                Partial = answers[index].Count(r => r == ItemResult.Partial),
                Unmet = answers[index].Count(r => r == ItemResult.Unmet),
            }).ToList(),
            Upcoming = followUps
                .Select(f => Upcoming(f.Kind.ToString(), f.DueOn, f.Assessment!.Facility, f.Assessment.Number, f.AssessmentId))
                .Concat(open.Where(f => f.DueOn is not null).Select(f => Upcoming("FindingDue", f.DueOn!.Value, f.Facility, f.Number, f.Id)))
                .Concat(expiring.Select(b => Upcoming("BadgeExpiry", DateOnly.FromDateTime(CairoTime.FromUtc(b.ExpiresAt!.Value)), b.Facility, b.Number, b.Id)))
                .OrderBy(u => u.On).Take(UpcomingCount).ToList(),
        });
    }

    public async Task<ServiceResult<TrainingDepartmentDto>> GetTrainingAsync()
    {
        logger.LogInformation("Reading the training department's figures");
        var now = Now;
        var today = DateOnly.FromDateTime(CairoTime.FromUtc(now));
        var windowStart = now.AddDays(-WindowDays);
        var enrollments = unitOfWork.Repository<Enrollment, Guid>();
        var certificates = unitOfWork.Repository<Certificate, Guid>();

        var registered = await enrollments.ListAllWithSpecAsync(new RegisteredSinceWithSpecs(CairoTime.ToUtc(new DateTime(today.Year - 1, 1, 1))));
        var cohorts = await unitOfWork.Repository<Cohort, Guid>().ListAllWithSpecAsync(new LiveCohortWithSpecs(today));
        var seats = (await enrollments.ListAllWithSpecAsync(EnrollmentWithSpecs.ForCohorts(cohorts.Select(c => c.Id).ToList()))).ToLookup(e => e.CohortId);
        var issued = await certificates.ListAllWithSpecAsync(new TrainingCertificateWithSpecs(CairoTime.ToUtc(new DateTime(today.Year, 1, 1))));

        // The journey follows the last 90 days' registrations; the task list needs the recently completed ones too.
        var recent = registered.Where(e => e.Status != EnrollmentStatus.Withdrawn && (e.CreatedAt >= windowStart || e.CompletedAt >= windowStart)).ToList();
        var recentCertificates = await certificates.ListAllWithSpecAsync(TrainingCertificateWithSpecs.ForEnrollments(recent.Select(e => e.Id).ToList()));
        var prepared = recentCertificates.Select(c => c.EnrollmentId!.Value).ToHashSet();
        var certified = recentCertificates.Where(c => c.IssuedAt is not null).Select(c => c.EnrollmentId!.Value).ToHashSet();
        var journey = recent.Where(e => e.CreatedAt >= windowStart).ToList();

        var transfers = await enrollments.ListAllWithSpecAsync(EnrollmentWithSpecs.ReceiptsWaiting());
        var uncertified = recent.Where(e => e.Status == EnrollmentStatus.Completed && e.PaymentStatus == PaymentStatus.Confirmed && !prepared.Contains(e.Id)).ToList();
        var tasks = transfers.Select(e => (Kind: "ConfirmTransfer", Enrollment: e, Since: e.ReceiptSubmittedAt ?? e.CreatedAt))
            .Concat(uncertified.Select(e => (Kind: "IssueCertificate", Enrollment: e, Since: e.CompletedAt ?? e.UpdatedAt)))
            .OrderBy(t => t.Since).Take(8).ToList();
        var named = (await enrollments.ListAllWithSpecAsync(EnrollmentWithSpecs.ByIdsWithDetails(tasks.Select(t => t.Enrollment.Id).ToList()))).ToDictionary(e => e.Id);

        bool Running(Cohort c) => c.Status == CohortStatus.InProgress || (c.Status == CohortStatus.Open && c.StartDate <= today);
        var running = cohorts.Where(Running).ToList();
        var finished = registered.Where(e => e.PaymentStatus == PaymentStatus.Confirmed && e.Status != EnrollmentStatus.Withdrawn
            && e.Cohort is { } c && c.EndDate < today && c.EndDate.Year == today.Year).ToList();

        return ServiceResult<TrainingDepartmentDto>.Ok(new TrainingDepartmentDto
        {
            ActiveTrainees = running.SelectMany(c => seats[c.Id]).Select(e => e.PersonId).Distinct().Count(),
            RunningCohorts = running.Count,
            CertificatesThisYear = issued.Count,
            FinishedTrainees = finished.Count,
            CompletedTrainees = finished.Count(e => e.Status == EnrollmentStatus.Completed),
            PendingTransfers = transfers.Count,
            RegisteredThisYear = ByMonth(registered, today.Year),
            RegisteredLastYear = ByMonth(registered, today.Year - 1),
            Journey = new TraineeJourneyDto
            {
                Registered = journey.Count,
                Paid = journey.Count(e => e.PaymentStatus == PaymentStatus.Confirmed),
                Completed = journey.Count(e => e.PaymentStatus == PaymentStatus.Confirmed && e.Status == EnrollmentStatus.Completed),
                Certified = journey.Count(e => certified.Contains(e.Id)),
            },
            Cohorts = cohorts.Where(c => c.Capacity > 0).Take(5).Select(c => new CohortSeatsDto
            {
                Id = c.Id,
                Code = c.Code,
                Program = Title(c.Program),
                StartDate = c.StartDate,
                Seats = seats[c.Id].Count(),
                Capacity = c.Capacity!.Value,
            }).ToList(),
            Programs = issued.Select(c => c.Enrollment?.Cohort?.Program).OfType<TrainingProgram>()
                .GroupBy(p => p.Id)
                .Select(g => new ProgramCertificatesDto { ProgramId = g.Key, Code = g.First().Code, Title = Title(g.First()), Certificates = g.Count() })
                .OrderByDescending(p => p.Certificates).Take(5).ToList(),
            Upcoming = cohorts
                .SelectMany(c => new[] { (Kind: "CohortStart", On: c.StartDate, Cohort: c), (Kind: "CohortEnd", On: c.EndDate, Cohort: c) })
                .Where(x => x.On >= today).OrderBy(x => x.On).Take(UpcomingCount)
                .Select(x => new UpcomingDto { Kind = x.Kind, On = x.On, Title = Title(x.Cohort.Program), Reference = x.Cohort.Code, RecordId = x.Cohort.Id })
                .ToList(),
            Tasks = tasks.Where(t => named.ContainsKey(t.Enrollment.Id)).Select(t => new TrainingTaskDto
            {
                Kind = t.Kind,
                PersonName = LocalizedText.Pick(named[t.Enrollment.Id].Person?.FullName ?? string.Empty, named[t.Enrollment.Id].Person?.FullNameAr),
                Program = Title(named[t.Enrollment.Id].Cohort?.Program),
                CohortId = t.Enrollment.CohortId,
                EnrollmentId = t.Enrollment.Id,
                Since = t.Since,
            }).ToList(),
        });
    }

    private static bool InMonth(DateTime utc, DateTime month) =>
        CairoTime.FromUtc(utc) is var at && at.Year == month.Year && at.Month == month.Month;

    private static int[] ByMonth(IEnumerable<Enrollment> registered, int year)
    {
        var months = new int[12];
        foreach (var at in registered.Select(e => CairoTime.FromUtc(e.CreatedAt)).Where(at => at.Year == year))
            months[at.Month - 1]++;
        return months;
    }

    private static UpcomingDto Upcoming(string kind, DateOnly on, Facility? facility, string? reference, Guid recordId) =>
        new() { Kind = kind, On = on, Title = AssessmentMappings.FacilityName(facility), Reference = reference, RecordId = recordId };

    private static string Title(TrainingProgram? program) => LocalizedText.Pick(program?.Title ?? string.Empty, program?.TitleAr);
}
