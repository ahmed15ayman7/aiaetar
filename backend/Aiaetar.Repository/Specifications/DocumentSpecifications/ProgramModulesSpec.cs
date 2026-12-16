using Aiaetar.Data.Entities;
using Aiaetar.Repository.Specifications;

namespace Aiaetar.Repository.Specifications.DocumentSpecifications;

// The modules of one programme, in the order the transcript prints them.
public class ProgramModulesSpec : BaseSpecification<ProgramModule>
{
    public ProgramModulesSpec(Guid programId)
        : base(x => x.ProgramId == programId)
    {
        ApplyOrderBy(x => x.Order);
    }
}
