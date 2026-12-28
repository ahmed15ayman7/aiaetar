using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;

namespace Aiaetar.Repository.Specifications.ManualSpecifications;

public class ManualWithSpecs : BaseSpecification<FacilityManual>
{
    // Newest first: the one being read (or that failed), then the one in use.
    public static ManualWithSpecs OfFacility(Guid facilityId)
    {
        var spec = new ManualWithSpecs(x => x.FacilityId == facilityId);
        spec.ApplyOrderByDescending(x => x.Id);
        return spec;
    }

    // The next manual whose reading is due, oldest first.
    public static ManualWithSpecs DueForReading(DateTime now)
    {
        var spec = new ManualWithSpecs(x => x.Status == ManualStatus.Reading && x.NextAttemptAt <= now);
        spec.ApplyOrderBy(x => x.Id);
        spec.ApplyPaging(0, 1);
        return spec;
    }

    private ManualWithSpecs(Expression<Func<FacilityManual, bool>> predicate)
        : base(predicate)
    {
    }
}

public class ManualPageWithSpecs : BaseSpecification<FacilityManualPage>
{
    // What an answer can come from: every page with text.
    public static ManualPageWithSpecs Searchable(Guid manualId) => new(x => x.ManualId == manualId && x.Embedding != null);

    public static ManualPageWithSpecs Unreadable(IReadOnlyCollection<Guid> manualIds) => new(x => manualIds.Contains(x.ManualId) && !x.Readable);

    public static ManualPageWithSpecs Page(Guid manualId, int number) => new(x => x.ManualId == manualId && x.Number == number);

    private ManualPageWithSpecs(Expression<Func<FacilityManualPage, bool>> predicate)
        : base(predicate) => ApplyOrderBy(x => x.Number);
}
