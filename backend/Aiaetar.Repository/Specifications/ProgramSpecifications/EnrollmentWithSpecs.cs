using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.ProgramSpecifications;

public class EnrollmentWithSpecs : BaseSpecification<Enrollment>
{
    public EnrollmentWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
        AddFullIncludes();
    }

    public EnrollmentWithSpecs(EnrollmentListFilter filter, PaginationSpecification paging)
        : base(BuildListPredicate(filter))
    {
        AddFullIncludes();
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);

        // Scope: the oldest uploaded receipt first; then by registration date.
        ApplyOrderBy(x => x.ReceiptSubmittedAt ?? x.CreatedAt);
    }

    // Bulk confirmation: every requested enrollment in one query (Architecture rule 11). No navigations, so
    // attaching the rows for update touches only the enrollments.
    public static EnrollmentWithSpecs ByIds(IReadOnlyCollection<Guid> ids) => new(x => ids.Contains(x.Id));

    // Enrollment counts for a page of cohorts, in one query.
    public static EnrollmentWithSpecs ForCohorts(IReadOnlyCollection<Guid> cohortIds) =>
        new(x => cohortIds.Contains(x.CohortId) && x.Status != EnrollmentStatus.Withdrawn);

    // Group issue: each person's registrations in a program that already make them eligible, in one query.
    public static EnrollmentWithSpecs EligibleInProgram(Guid programId, IReadOnlyCollection<Guid> personIds) =>
        new(x => personIds.Contains(x.PersonId) && x.Cohort!.ProgramId == programId
            && x.PaymentStatus == PaymentStatus.Confirmed && x.Status != EnrollmentStatus.Withdrawn);

    public static EnrollmentWithSpecs ForCohortAndPerson(Guid cohortId, Guid personId) =>
        new(x => x.CohortId == cohortId && x.PersonId == personId);

    // Every registration in a cohort, withdrawn ones too: a withdrawn trainee can't be registered again.
    public static EnrollmentWithSpecs AllInCohort(Guid cohortId) => new(x => x.CohortId == cohortId);

    // The trainees of a facility's own cohorts, for its portal: everyone, one department's, or one person's by email.
    public static EnrollmentWithSpecs OfFacility(Guid facilityId, Guid? departmentId, string? email)
    {
        var spec = new EnrollmentWithSpecs(x => x.Cohort!.FacilityId == facilityId && x.Cohort.Type == CohortType.Contract
            && x.Status != EnrollmentStatus.Withdrawn
            && (departmentId == null || x.DepartmentId == departmentId)
            && (email == null || x.Person!.Email!.ToLower() == email));
        spec.AddInclude(x => x.Person!);
        return spec;
    }

    public static EnrollmentWithSpecs OfFacility(Guid facilityId, Guid id) => new(x => x.Id == id && x.Cohort!.FacilityId == facilityId);

    // The trainee's private receipt link, looked up by the SHA-256 of its 32-byte token (high entropy, so a unique
    // hash index is safe here, unlike a short OTP).
    public static EnrollmentWithSpecs ByReceiptLink(string tokenHash) => new(x => x.ReceiptLinkTokenHash == tokenHash, fullIncludes: true);

    // Cohort start reminders: everyone still registered in a cohort that starts on that day, with what the email needs.
    public static EnrollmentWithSpecs StartingOn(DateOnly day) =>
        new(x => x.Cohort!.StartDate == day && x.Status == EnrollmentStatus.Registered && x.Cohort.Status != CohortStatus.Cancelled, fullIncludes: true);

    // The CEO's daily digest: transfers waiting for a decision (no navigations; only the dates are read).
    public static EnrollmentWithSpecs ReceiptsWaiting() => new(x => x.PaymentStatus == PaymentStatus.ReceiptSubmitted);

    // Several enrollments with person, cohort and program, for emails after a bulk change.
    public static EnrollmentWithSpecs ByIdsWithDetails(IReadOnlyCollection<Guid> ids) => new(x => ids.Contains(x.Id), fullIncludes: true);

    private EnrollmentWithSpecs(Expression<Func<Enrollment, bool>> criteria, bool fullIncludes = false)
        : base(criteria)
    {
        if (fullIncludes)
            AddFullIncludes();
    }

    private void AddFullIncludes()
    {
        AddInclude("Cohort.Program");
        AddInclude(x => x.Person!);
    }

    private static Expression<Func<Enrollment, bool>> BuildListPredicate(EnrollmentListFilter f) =>
        x => (f.CohortId == null || x.CohortId == f.CohortId)
            && (f.PersonId == null || x.PersonId == f.PersonId)
            && (f.PaymentStatus == null || x.PaymentStatus == f.PaymentStatus)
            && (f.CohortType == null || x.Cohort!.Type == f.CohortType)
            && (f.Status == null || x.Status == f.Status)
            && (!f.HasDiscountOnly || x.DiscountAmount > 0);
}

public sealed record EnrollmentListFilter(
    Guid? CohortId, Guid? PersonId, PaymentStatus? PaymentStatus, CohortType? CohortType, EnrollmentStatus? Status, bool HasDiscountOnly);
