using System.Linq.Expressions;

using Aiaetar.Data.Entities;

namespace Aiaetar.Repository.Specifications.RegistrationSpecifications;

// A page whose program is in the recycle bin is left out of every query: the program is its content.
public class RegistrationPageWithSpecs : BaseSpecification<RegistrationPage>
{
    private RegistrationPageWithSpecs(Expression<Func<RegistrationPage, bool>> criteria)
        : base(criteria)
    {
        AddInclude("Program.Modules");
    }

    // Newest first.
    public static RegistrationPageWithSpecs All()
    {
        var spec = new RegistrationPageWithSpecs(x => x.Program!.DeletedAt == null);
        spec.ApplyOrderByDescending(x => x.CreatedAt);
        return spec;
    }

    public static RegistrationPageWithSpecs ForProgram(Guid programId) => new(x => x.ProgramId == programId && x.Program!.DeletedAt == null);

    public static RegistrationPageWithSpecs BySlug(string slug) => new(x => x.Slug == slug && x.Program!.DeletedAt == null);
}
