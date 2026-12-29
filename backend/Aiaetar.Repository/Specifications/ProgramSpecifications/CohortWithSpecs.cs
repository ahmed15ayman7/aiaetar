using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.ProgramSpecifications;

public class CohortWithSpecs : BaseSpecification<Cohort>
{
    public CohortWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
        AddInclude(x => x.Program!);
        AddInclude("Trainers.Person");
    }

    public CohortWithSpecs(CohortListFilter filter, PaginationSpecification paging)
        : base(BuildListPredicate(filter))
    {
        AddInclude(x => x.Program!);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
        ApplyOrderBy(x => x.StartDate);
    }

    public static CohortWithSpecs ByCode(string code) => new(x => x.Code == code);

    public static CohortWithSpecs ForProgram(Guid programId) => new(x => x.ProgramId == programId);

    // Codes already used this year for a program, to number the next cohort.
    public static CohortWithSpecs ForProgramYear(Guid programId, int year) =>
        new(x => x.ProgramId == programId && x.StartDate.Year == year);

    // The public site: open cohorts of published programs that haven't started yet.
    public static CohortWithSpecs OpenForRegistration(IReadOnlyCollection<Guid> programIds, DateOnly today) =>
        new(x => programIds.Contains(x.ProgramId) && x.Type == CohortType.Open && x.Status == CohortStatus.Open && x.StartDate >= today);

    // The contract cohorts booked by a facility, for its portal.
    public static CohortWithSpecs OfFacility(Guid facilityId, Guid? id = null)
    {
        var spec = new CohortWithSpecs(x => x.FacilityId == facilityId && x.Type == CohortType.Contract && (id == null || x.Id == id));
        spec.AddInclude(x => x.Program!);
        return spec;
    }

    private CohortWithSpecs(Expression<Func<Cohort, bool>> criteria)
        : base(criteria)
    {
        ApplyOrderBy(x => x.StartDate);
    }

    private static Expression<Func<Cohort, bool>> BuildListPredicate(CohortListFilter f) =>
        x => (f.ProgramId == null || x.ProgramId == f.ProgramId)
            && (f.Type == null || x.Type == f.Type)
            && (f.Status == null || x.Status == f.Status)
            && (f.TrainerPersonId == null || x.Trainers.Any(t => t.PersonId == f.TrainerPersonId))
            && (f.From == null || x.EndDate >= f.From)
            && (f.To == null || x.StartDate <= f.To)
            && (!f.ReceiptWaiting || (x.ContractReceiptAt != null && !x.ContractPaid))
            && (f.Linked == null || (x.Type == CohortType.Contract && (x.FacilityId != null) == f.Linked));
}

public sealed record CohortListFilter(Guid? ProgramId, CohortType? Type, CohortStatus? Status, Guid? TrainerPersonId, DateOnly? From, DateOnly? To, bool ReceiptWaiting = false, bool? Linked = null);
