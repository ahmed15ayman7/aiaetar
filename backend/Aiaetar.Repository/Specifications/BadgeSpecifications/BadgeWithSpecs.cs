using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.BadgeSpecifications;

// The badge register is institute-wide, managed under badges.* permissions, not rows owned by one user.
public class BadgeWithSpecs : BaseSpecification<Badge>
{
    public BadgeWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
        AddInclude(x => x.Facility!);
        AddInclude(x => x.Conditions);
    }

    public BadgeWithSpecs(BadgeListFilter filter, PaginationSpecification paging)
        : base(BuildListPredicate(filter))
    {
        AddInclude(x => x.Facility!);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
        ApplyOrderByDescending(x => x.CreatedAt);
    }

    public static BadgeWithSpecs ByVerifyCode(string verifyCode) =>
        new(x => x.VerifyCode == verifyCode, withFacility: true);

    // Live badges of one facility, for the facility's own page.
    public static BadgeWithSpecs ForFacility(Guid facilityId) =>
        new(x => x.FacilityId == facilityId && x.Status != BadgeStatus.Withdrawn, withFacility: false);

    // The same with the conditions, for the facility's own portal.
    public static BadgeWithSpecs ForPortal(Guid facilityId, Guid? id = null)
    {
        var spec = new BadgeWithSpecs(x => x.FacilityId == facilityId && (id == null || x.Id == id) && x.Status != BadgeStatus.Withdrawn, withFacility: true);
        spec.AddInclude(x => x.Conditions);
        spec.ApplyOrderByDescending(x => x.CreatedAt);
        return spec;
    }

    // Issued badges that expire within the window: the 60-day renewal warning.
    public static BadgeWithSpecs ExpiringBefore(DateTime limit) =>
        new(x => x.Status == BadgeStatus.Issued && x.ExpiresAt != null && x.ExpiresAt <= limit, withFacility: true);

    // Badges in force now, for the department page.
    public static BadgeWithSpecs Active(DateTime now) =>
        new(x => x.Status == BadgeStatus.Issued && x.ExpiresAt > now, withFacility: true);

    private BadgeWithSpecs(Expression<Func<Badge, bool>> criteria, bool withFacility)
        : base(criteria)
    {
        if (withFacility)
            AddInclude(x => x.Facility!);
    }

    private static Expression<Func<Badge, bool>> BuildListPredicate(BadgeListFilter f) =>
        x => (f.FacilityId == null || x.FacilityId == f.FacilityId)
            && (f.Type == null || x.Type == f.Type)
            && (f.Status == null || x.Status == f.Status)
            && (f.Search == null || x.Number!.Contains(f.Search) || x.VerifyCode == f.Search
                || x.Facility!.Name.Contains(f.Search) || x.Facility!.NameAr!.Contains(f.Search));
}

public sealed record BadgeListFilter(Guid? FacilityId, BadgeType? Type, BadgeStatus? Status, string? Search);
