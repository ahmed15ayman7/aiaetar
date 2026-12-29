using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.AssessmentSpecifications;

// Assessments are institute-wide, managed under quality.* permissions, not rows owned by one user.
public class FacilityAssessmentWithSpecs : BaseSpecification<FacilityAssessment>
{
    public FacilityAssessmentWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
        AddInclude("Facility.Holding");
        AddInclude(x => x.Items);
        AddInclude(x => x.FollowUps);
        AddInclude(x => x.Findings);
        AddInclude(x => x.Measurement!);
        ApplySplitQuery();
    }

    public FacilityAssessmentWithSpecs(AssessmentListFilter filter, PaginationSpecification paging)
        : base(BuildListPredicate(filter))
    {
        AddInclude(x => x.Facility!);
        AddInclude(x => x.Items);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
        ApplyOrderByDescending(x => x.CreatedAt);
        ApplySplitQuery();
    }

    // The department page's yearly figures and what is still open: dates and status only, no navigations.
    public static FacilityAssessmentWithSpecs AuditedSinceOrOpen(DateOnly from) =>
        new(x => x.AuditDate >= from || x.Status != AssessmentStatus.Approved);

    // What a facility sees of its own assessments: the approved ones, newest first.
    public static FacilityAssessmentWithSpecs ApprovedOf(Guid facilityId, int take)
    {
        var spec = new FacilityAssessmentWithSpecs(x => x.FacilityId == facilityId && x.Status == AssessmentStatus.Approved);
        spec.AddInclude(x => x.Items);
        spec.AddInclude(x => x.FollowUps);
        spec.AddInclude("Measurement.Answers");
        spec.ApplyOrderByDescending(x => x.AuditDate);
        spec.ApplyThenBy(x => x.Id);
        spec.ApplyPaging(0, take);
        spec.ApplySplitQuery();
        return spec;
    }

    private FacilityAssessmentWithSpecs(Expression<Func<FacilityAssessment, bool>> criteria)
        : base(criteria)
    {
    }

    private static Expression<Func<FacilityAssessment, bool>> BuildListPredicate(AssessmentListFilter f) =>
        x => (f.FacilityId == null || x.FacilityId == f.FacilityId)
            && (f.Status == null || x.Status == f.Status)
            && (f.Search == null || x.Number.Contains(f.Search) || x.LeadAuditor.Contains(f.Search)
                || x.Facility!.Name.Contains(f.Search) || x.Facility!.NameAr!.Contains(f.Search));
}

public sealed record AssessmentListFilter(Guid? FacilityId, AssessmentStatus? Status, string? Search);

// Dates still ahead (or late and not done), nearest first.
public class UpcomingFollowUpWithSpecs : BaseSpecification<AssessmentFollowUp>
{
    public UpcomingFollowUpWithSpecs(int take)
        : base(x => x.DoneAt == null && x.Assessment!.DeletedAt == null)
    {
        AddInclude("Assessment.Facility");
        ApplyOrderBy(x => x.DueOn);
        ApplyPaging(0, take);
    }

    public UpcomingFollowUpWithSpecs(Guid assessmentId, Guid id)
        : base(x => x.Id == id && x.AssessmentId == assessmentId)
    {
    }
}
