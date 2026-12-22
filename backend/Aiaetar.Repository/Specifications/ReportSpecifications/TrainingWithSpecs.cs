using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;

namespace Aiaetar.Repository.Specifications.ReportSpecifications;

// The training department page. Registrations since a moment, with the cohort whose dates the completion rate reads.
public class RegisteredSinceWithSpecs : BaseSpecification<Enrollment>
{
    public RegisteredSinceWithSpecs(DateTime from)
        : base(x => x.CreatedAt >= from) => AddInclude(x => x.Cohort!);
}

// Cohorts that haven't ended or been cancelled, nearest start first.
public class LiveCohortWithSpecs : BaseSpecification<Cohort>
{
    public LiveCohortWithSpecs(DateOnly today)
        : base(x => x.EndDate >= today && x.Status != CohortStatus.Cancelled && x.Status != CohortStatus.Completed)
    {
        AddInclude(x => x.Program!);
        ApplyOrderBy(x => x.StartDate);
    }
}

public class TrainingCertificateWithSpecs : BaseSpecification<Certificate>
{
    // People's certificates issued since a moment, with the program each one came from.
    public TrainingCertificateWithSpecs(DateTime issuedFrom)
        : this(x => x.PersonId != null && x.IssuedAt >= issuedFrom) => AddInclude("Enrollment.Cohort.Program");

    private TrainingCertificateWithSpecs(Expression<Func<Certificate, bool>> criteria)
        : base(criteria)
    {
    }

    public static TrainingCertificateWithSpecs ForEnrollments(IReadOnlyCollection<Guid> ids) =>
        new(x => x.EnrollmentId != null && ids.Contains(x.EnrollmentId.Value));
}
