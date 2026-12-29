using System.Globalization;

using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.AssessmentSpecifications;
using Aiaetar.Repository.Specifications.BadgeSpecifications;
using Aiaetar.Repository.Specifications.CertificateSpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Repository.Specifications.PortalSpecifications;
using Aiaetar.Repository.Specifications.ProgramSpecifications;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AssessmentService;
using Aiaetar.Services.Services.AssessmentService.Dtos;
using Aiaetar.Services.Services.BadgeService;
using Aiaetar.Services.Services.PortalService.Dtos;

namespace Aiaetar.Services.Services.PortalService;

// What a facility reads about itself: home, readiness, its own details and its activity log.
public interface IPortalOverviewService
{
    Task<ServiceResult<PortalHomeDto>> GetHomeAsync(PortalMember member);
    Task<ServiceResult<PortalReadinessDto>> GetReadinessAsync(PortalMember member);
    Task<ServiceResult<PortalFacilityDto>> GetFacilityAsync(PortalMember member);
    Task<ServiceResult<PortalFacilityDto>> UpdateContactsAsync(PortalMember member, UpdatePortalContactsDto dto);
    Task<ServiceResult<PaginatedResultDto<PortalActivityDto>>> GetActivityAsync(PortalMember member, int pageIndex, int pageSize);
}

public class PortalOverviewService(
    IUnitOfWork unitOfWork,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<PortalOverviewService> logger) : IPortalOverviewService
{
    // Enough points for the trend; older assessments stay with the institute.
    private const int Assessments = 8;
    private const int Months = 6;

    // A badge asks for its renewal this long before it ends, as the institute's own reminder does.
    internal const int RenewalDays = 60;

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    // Home sums up the other sections, so each figure is left out unless its own section is open to the member. The
    // calendar (visits, end dates) is home's own.
    public async Task<ServiceResult<PortalHomeDto>> GetHomeAsync(PortalMember member)
    {
        var now = Now;
        var today = DateOnly.FromDateTime(CairoTime.FromUtc(now));
        var assessments = await ApprovedAsync(member.FacilityId);
        var findings = member.Can(PortalSections.Findings)
            ? await unitOfWork.Repository<QualityFinding, Guid>()
                .ListAllWithSpecAsync(QualityFindingWithSpecs.ForFacility(member.FacilityId, member.OnlyDepartment, PortalFindingService.Rows))
            : [];
        var badges = await unitOfWork.Repository<Badge, Guid>().ListAllWithSpecAsync(BadgeWithSpecs.ForPortal(member.FacilityId));
        var certificates = await unitOfWork.Repository<Certificate, Guid>().ListAllWithSpecAsync(CertificateWithSpecs.OfFacility(member.FacilityId));
        var trainees = member.Can(PortalSections.Training)
            ? await unitOfWork.Repository<Enrollment, Guid>()
                .ListAllWithSpecAsync(EnrollmentWithSpecs.OfFacility(member.FacilityId, member.OnlyTraineesOf, member.OnlyTrainee))
            : [];
        var owed = member.Can(PortalSections.Payments)
            ? (await unitOfWork.Repository<Cohort, Guid>().ListAllWithSpecAsync(CohortWithSpecs.OfFacility(member.FacilityId)))
                .Where(c => c is { ContractPaid: false, ContractAmount: > 0, Status: not CohortStatus.Cancelled }).ToList()
            : null;

        var tasks = findings.Where(f => f.Status == FindingStatus.Open)
            .Select(f => new PortalTaskDto { Kind = "Finding", Id = f.Id, Title = f.Requirement, Number = f.Number, DueOn = f.DueOn }).ToList();
        if (member.Can(PortalSections.Badges))
            tasks.AddRange(badges.Where(b => b.Status == BadgeStatus.Issued && b.ExpiresAt < now.AddDays(RenewalDays)).Select(b => new PortalTaskDto
            {
                Kind = "Badge",
                Id = b.Id,
                Title = LocalizedText.Pick(b.Type.TypeName(), b.Type.TypeNameAr()),
                Number = b.Number,
                DueOn = Day(b.ExpiresAt!.Value),
            }));
        tasks.AddRange((owed ?? []).Where(c => c.ContractReceiptAt is null).Select(c => new PortalTaskDto
        {
            Kind = "Payment",
            Id = c.Id,
            Title = LocalizedText.Pick(c.Program!.Title, c.Program.TitleAr),
            Number = c.Code,
            DueOn = c.StartDate,
        }));

        var thisMonth = new DateOnly(today.Year, today.Month, 1);
        return ServiceResult<PortalHomeDto>.Ok(new PortalHomeDto
        {
            Assessment = member.Can(PortalSections.Readiness) ? Latest(assessments) : null,
            Trend = member.Can(PortalSections.Readiness) ? Trend(assessments) : [],
            OpenFindings = findings.Count(f => f.Status != FindingStatus.Closed),
            OverdueFindings = findings.Count(f => f.Status != FindingStatus.Closed && f.DueOn < today),
            FindingMonths = Enumerable.Range(0, Months).Select(i => thisMonth.AddMonths(i - Months + 1)).Select(month => new PortalMonthDto
            {
                Month = month.ToString("yyyy-MM", CultureInfo.InvariantCulture),
                Opened = findings.Count(f => Month(f.CreatedAt) == month),
                Closed = findings.Count(f => f.ClosedAt is { } at && Month(at) == month),
            }).ToList(),
            Validity = badges.Where(b => b is { Status: BadgeStatus.Issued, IssuedAt: not null, ExpiresAt: not null }).Select(b => new PortalValidityDto
            {
                Kind = "Badge",
                Title = LocalizedText.Pick(b.Type.TypeName(), b.Type.TypeNameAr()),
                Number = b.Number,
                From = b.IssuedAt!.Value,
                Until = b.ExpiresAt!.Value,
            }).Concat(certificates.Where(c => c is { Status: CertificateStatus.Issued, IssuedAt: not null, ExpiresAt: not null }).Select(c => new PortalValidityDto
            {
                Kind = "Certificate",
                Title = LocalizedText.Pick(c.Template!.Name, c.Template.NameAr),
                Number = c.Serial,
                From = c.IssuedAt!.Value,
                Until = c.ExpiresAt!.Value,
            })).OrderBy(v => v.Until).ToList(),
            Visits = assessments.SelectMany(a => a.FollowUps).Where(f => f.DoneAt is null).OrderBy(f => f.DueOn)
                .Select(f => new PortalVisitDto { Kind = f.Kind.ToString(), DueOn = f.DueOn, Note = f.Note }).ToList(),
            Tasks = tasks.OrderBy(t => t.DueOn ?? DateOnly.MaxValue).ToList(),
            AmountDue = owed?.Sum(c => c.ContractAmount!.Value),
            OpenRequests = member.Can(PortalSections.Requests)
                ? await unitOfWork.Repository<FacilityRequest, Guid>().CountWithSpecAsync(FacilityRequestWithSpecs.OpenOf(member.FacilityId))
                : null,
            Trainees = trainees.Count,
            TraineesCompleted = trainees.Count(e => e.Status == EnrollmentStatus.Completed),
        });
    }

    public async Task<ServiceResult<PortalReadinessDto>> GetReadinessAsync(PortalMember member)
    {
        var assessments = await ApprovedAsync(member.FacilityId);
        if (assessments.Count == 0)
            return ServiceResult<PortalReadinessDto>.Ok(new PortalReadinessDto { Trend = [], Groups = [], Missing = [], Plan = [] });

        var latest = assessments[0];
        var answers = latest.Items.ToDictionary(i => i.Position);
        var previous = assessments.Count > 1 ? assessments[1].Items : null;
        var plan = latest.Plan.ToDictionary(p => p.Position);
        return ServiceResult<PortalReadinessDto>.Ok(new PortalReadinessDto
        {
            Assessment = Latest(assessments),
            Trend = Trend(assessments),
            Groups = AssessmentCatalog.Groups.Select((group, index) => new PortalGroupDto
            {
                Name = LocalizedText.Pick(group.Name, group.NameAr),
                Percent = GroupPercent(latest.Items, index),
                PreviousPercent = previous is null ? null : GroupPercent(previous, index),
            }).ToList(),
            Missing = AssessmentCatalog.Items
                .Where(i => answers.GetValueOrDefault(i.Position)?.Result is ItemResult.Partial or ItemResult.Unmet)
                .OrderByDescending(i => i.Critical)
                .Select(i =>
                {
                    var party = AssessmentCatalog.PartyName(i.Party);
                    return new PortalMissingItemDto
                    {
                        Position = i.Position,
                        Text = LocalizedText.Pick(i.Text, i.TextAr),
                        Party = LocalizedText.Pick(party.Name, party.NameAr),
                        Critical = i.Critical,
                        Result = answers[i.Position].Result!.Value.ToString(),
                        Note = answers[i.Position].Note,
                    };
                }).ToList(),
            Plan = AssessmentCatalog.PlanActions.Where(a => plan.GetValueOrDefault(a.Position)?.DueOn is not null).Select(a => new AssessmentPlanRowDto
            {
                Position = a.Position,
                Action = LocalizedText.Pick(a.Text, a.TextAr),
                Critical = a.Critical,
                Responsible = plan[a.Position].Responsible ?? LocalizedText.Pick(a.Responsible, a.ResponsibleAr),
                DueOn = plan[a.Position].DueOn,
            }).OrderBy(a => a.DueOn).ToList(),
            Conclusion = latest.Conclusion,
            MeasurementAnswered = latest.Measurement?.Answers.Count(a => a.Result is not null),
            MeasurementTotal = latest.Measurement is null ? null : MeasurementCatalog.Questions.Count,
        });
    }

    public async Task<ServiceResult<PortalFacilityDto>> GetFacilityAsync(PortalMember member) =>
        ServiceResult<PortalFacilityDto>.Ok(await ToDtoAsync((await unitOfWork.Repository<Facility, Guid>().GetByIdAsync(member.FacilityId))!));

    public async Task<ServiceResult<PortalFacilityDto>> UpdateContactsAsync(PortalMember member, UpdatePortalContactsDto dto)
    {
        logger.LogInformation("User {UserId} updating the contacts of facility {FacilityId}", member.UserId, member.FacilityId);
        var facility = (await unitOfWork.Repository<Facility, Guid>().GetByIdAsync(member.FacilityId))!;
        var address = Trimmed(dto.Address);
        // The page shows one address, in the reader's language: an edit replaces the wording it showed.
        if ((address ?? string.Empty) != LocalizedText.Pick(facility.Address ?? string.Empty, facility.AddressAr))
            (facility.Address, facility.AddressAr) = LocalizedText.IsArabic ? (facility.Address, address) : (address, facility.AddressAr);
        facility.Email = Trimmed(dto.Email)?.ToLowerInvariant();
        facility.Phone = Trimmed(dto.Phone);
        facility.SearchText = FacilityService.FacilityMappings.BuildSearchText(
            facility.Name, facility.NameAr, facility.CommercialRegister, facility.Activity, facility.ActivityAr, facility.Email);
        facility.UpdatedById = member.UserId;
        facility.UpdatedAt = Now;
        await unitOfWork.Repository<FacilityActivity, Guid>().AddAsync(member.Did("facility.contacts", null, Now));
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<PortalFacilityDto>.Ok(await ToDtoAsync(facility), localizer["Facilities.Updated"]);
    }

    public async Task<ServiceResult<PaginatedResultDto<PortalActivityDto>>> GetActivityAsync(PortalMember member, int pageIndex, int pageSize)
    {
        var paging = new PaginationSpecification { PageIndex = pageIndex, PageSize = pageSize };
        var spec = new FacilityActivityWithSpecs(member.FacilityId, paging);
        var repo = unitOfWork.Repository<FacilityActivity, Guid>();
        var rows = await repo.ListAllWithSpecAsync(spec);
        return ServiceResult<PaginatedResultDto<PortalActivityDto>>.Ok(new PaginatedResultDto<PortalActivityDto>(rows.Select(a => new PortalActivityDto
        {
            Id = a.Id,
            Name = LocalizedText.Pick(a.ActorName, a.ActorNameAr),
            Role = a.ActorRole.ToString(),
            Type = a.Type,
            Subject = a.Subject,
            At = a.At,
        }).ToList(), paging.PageIndex, paging.PageSize, await repo.CountWithSpecAsync(spec)));
    }

    private Task<IReadOnlyList<FacilityAssessment>> ApprovedAsync(Guid facilityId) =>
        unitOfWork.Repository<FacilityAssessment, Guid>().ListAllWithSpecAsync(FacilityAssessmentWithSpecs.ApprovedOf(facilityId, Assessments));

    private static PortalAssessmentDto? Latest(IReadOnlyList<FacilityAssessment> assessments)
    {
        if (assessments.Count == 0)
            return null;
        var score = AssessmentScoring.Calculate(assessments[0].Items);
        return new PortalAssessmentDto
        {
            Number = assessments[0].Number,
            AuditDate = assessments[0].AuditDate,
            LeadAuditor = assessments[0].LeadAuditor,
            Percent = Percent(score),
            Score = score.ToDto(),
            GateNames = AssessmentCatalog.Gates.Select(g => LocalizedText.Pick(g.Name, g.NameAr)).ToList(),
        };
    }

    private static List<PortalTrendPointDto> Trend(IReadOnlyList<FacilityAssessment> assessments) => assessments.Reverse().Select(a =>
    {
        var score = AssessmentScoring.Calculate(a.Items);
        return new PortalTrendPointDto { Number = a.Number, Date = a.AuditDate, Percent = Percent(score), Verdict = score.Verdict.ToString() };
    }).ToList();

    private static int Percent(AssessmentScore score) => Share(score.Met, AssessmentCatalog.Items.Count - score.NotApplicable) ?? 0;

    private static int? GroupPercent(IEnumerable<AssessmentItem> items, int group)
    {
        var positions = AssessmentCatalog.Items.Where(i => i.Group == group).Select(i => i.Position).ToHashSet();
        var results = items.Where(i => positions.Contains(i.Position)).ToList();
        return Share(results.Count(r => r.Result == ItemResult.Met), positions.Count - results.Count(r => r.Result == ItemResult.NotApplicable));
    }

    // Rounded down, so 100 only ever means everything.
    private static int? Share(int part, int whole) => whole <= 0 ? null : part * 100 / whole;

    private static DateOnly Day(DateTime utc) => DateOnly.FromDateTime(CairoTime.FromUtc(utc));

    private static DateOnly Month(DateTime utc) => Day(utc).AddDays(1 - Day(utc).Day);

    private static string? Trimmed(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private async Task<PortalFacilityDto> ToDtoAsync(Facility facility)
    {
        var holding = facility.HoldingId is { } id ? await unitOfWork.Repository<Holding, Guid>().GetByIdAsync(id) : null;
        return new PortalFacilityDto
        {
            Name = LocalizedText.Pick(facility.Name, facility.NameAr),
            Holding = holding is null ? null : LocalizedText.Pick(holding.Name, holding.NameAr),
            CommercialRegister = facility.CommercialRegister,
            Activity = LocalizedText.Pick(facility.Activity ?? string.Empty, facility.ActivityAr),
            Sites = LocalizedText.Pick(facility.Sites ?? string.Empty, facility.SitesAr),
            Email = facility.Email,
            Phone = facility.Phone,
            Address = LocalizedText.Pick(facility.Address ?? string.Empty, facility.AddressAr),
            ContractNumber = facility.ContractNumber,
            ContractStartsOn = facility.ContractStartsOn,
            ContractEndsOn = facility.ContractEndsOn,
        };
    }
}
