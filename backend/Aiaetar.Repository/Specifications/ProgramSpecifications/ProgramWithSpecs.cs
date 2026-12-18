using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.ProgramSpecifications;

// Programs, cohorts and enrollments are institute records under programs.* / people.view, not user-owned rows,
// so no owner parameter (CLAUDE.md Architecture rule 12 covers user-owned data).
public class ProgramWithSpecs : BaseSpecification<TrainingProgram>
{
    public ProgramWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
        AddInclude(x => x.Modules);
    }

    public ProgramWithSpecs(string? search, ProgramCategory? category, ProgramStatus? status, PaginationSpecification paging)
        : base(BuildListPredicate(search, category, status))
    {
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
        ApplyOrderBy(x => x.Code);
    }

    public static ProgramWithSpecs ByCode(string code) => new(x => x.Code == code);

    // A published programme whose picture is the uploaded file at this URL ending (/public/programs/images/{id}).
    public static ProgramWithSpecs PublishedWithImage(string urlEnding) =>
        new(x => x.Status == ProgramStatus.Published && x.ImagePath != null && x.ImagePath.EndsWith(urlEnding));

    // A course typed by hand on the group issue screen: matched to a program by its English or Arabic title,
    // ignoring case. Expects the title already trimmed and lower-cased.
    public static ProgramWithSpecs ByTitle(string lowerTitle) =>
        new(x => x.Title.ToLower() == lowerTitle || (x.TitleAr != null && x.TitleAr.ToLower() == lowerTitle));

    // The public site: published programs with their modules.
    public static ProgramWithSpecs PublishedByCode(string code) =>
        new(x => x.Code == code && x.Status == ProgramStatus.Published, includeModules: true);

    // The whole public catalog with modules, in one query.
    public static ProgramWithSpecs PublishedWithModules()
    {
        var spec = new ProgramWithSpecs(x => x.Status == ProgramStatus.Published, includeModules: true);
        spec.ApplyOrderBy(x => x.Code);
        return spec;
    }

    private ProgramWithSpecs(Expression<Func<TrainingProgram, bool>> criteria, bool includeModules = false)
        : base(criteria)
    {
        if (includeModules)
            AddInclude(x => x.Modules);
    }

    private static Expression<Func<TrainingProgram, bool>> BuildListPredicate(string? search, ProgramCategory? category, ProgramStatus? status)
    {
        var term = search?.Trim().ToLower();
        return x => (category == null || x.Category == category)
            && (status == null || x.Status == status)
            && (string.IsNullOrEmpty(term)
                || x.Code.ToLower().Contains(term)
                || x.Title.ToLower().Contains(term)
                || (x.TitleAr != null && x.TitleAr.Contains(term)));
    }
}
