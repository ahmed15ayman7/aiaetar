using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.CertificateSpecifications;

// Certificates are institute records under certificates.* permissions, not rows owned by one user, so no owner
// parameter (CLAUDE.md Architecture rule 12 covers user-owned data).
public class CertificateWithSpecs : BaseSpecification<Certificate>
{
    public CertificateWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
        AddWorkingIncludes();
    }

    // A partner looks a certificate up by the serial printed on it, which is unique.
    public CertificateWithSpecs(string serial)
        : base(x => x.Serial == serial)
    {
        AddInclude(x => x.Template!);
    }

    public CertificateWithSpecs(CertificateListFilter filter, PaginationSpecification paging)
        : base(BuildListPredicate(filter))
    {
        AddInclude(x => x.Template!);
        AddInclude(x => x.Person!);
        AddInclude(x => x.Facility!);
        AddInclude(x => x.Versions);
        ApplySplitQuery();
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
        ApplyOrderByDescending(x => x.IssuedAt ?? x.CreatedAt);
    }

    // Excel export: the register's filter and order, up to `max` rows.
    public static CertificateWithSpecs Export(CertificateListFilter filter, int max)
    {
        var spec = new CertificateWithSpecs(BuildListPredicate(filter));
        spec.ApplyPaging(0, max);
        spec.ApplyOrderByDescending(x => x.IssuedAt ?? x.CreatedAt);
        return spec;
    }

    // "مستني اعتمادك": certificates with a version waiting for approval, oldest submission first.
    public static CertificateWithSpecs ApprovalQueue(PaginationSpecification paging)
    {
        var spec = new CertificateWithSpecs(x => x.Versions.Any(v => v.State == CertificateVersionState.PendingApproval));
        spec.ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
        spec.ApplyOrderBy(x => x.Versions.Where(v => v.State == CertificateVersionState.PendingApproval).Min(v => v.SubmittedAt)!);
        return spec;
    }

    // Bulk approval: the whole batch in one query (Architecture rule 11), with what approving needs.
    public static CertificateWithSpecs ByIds(IReadOnlyCollection<Guid> ids)
    {
        var spec = new CertificateWithSpecs(x => ids.Contains(x.Id));
        spec.AddInclude(x => x.Events);
        spec.AddInclude("Enrollment.Cohort.Program");
        return spec;
    }

    // The verification log and its chart name each certificate checked: its serial and its holder, one query for
    // the page. A binned revoked certificate was still checked, so it is named too.
    public static CertificateWithSpecs Labels(IReadOnlyCollection<Guid> ids)
    {
        var spec = new CertificateWithSpecs(x => ids.Contains(x.Id));
        spec.AddInclude(x => x.Person!);
        spec.AddInclude(x => x.Facility!);
        spec.IncludeDeleted();
        return spec;
    }

    // Public verification: an issued certificate (it has a serial) with what the page prints. Unique indexes on
    // VerifyCode and Serial serve both lookups.
    public static CertificateWithSpecs ByVerifyCode(string code) => ForVerification(x => x.Serial != null && x.VerifyCode == code);

    // Whoever holds a code, deleted ones included: their codes stay taken.
    public static CertificateWithSpecs HoldingVerifyCode(string code)
    {
        var spec = new CertificateWithSpecs(x => x.VerifyCode == code);
        spec.IncludeDeleted();
        return spec;
    }

    public static CertificateWithSpecs BySerial(string serial) => ForVerification(x => x.Serial != null && x.Serial == serial);

    // Verification by ID number: only the person's certificates that are currently valid.
    public static CertificateWithSpecs ValidForPerson(Guid personId, DateTime now) =>
        ForVerification(x => x.Serial != null && x.PersonId == personId && x.Status == CertificateStatus.Issued
            && (x.ExpiresAt == null || x.ExpiresAt > now));

    // Expiry reminders: issued certificates whose validity ends inside the window.
    public static CertificateWithSpecs ExpiringBetween(DateTime from, DateTime to) =>
        ForVerification(x => x.Serial != null && x.Status == CertificateStatus.Issued && x.ExpiresAt != null && x.ExpiresAt >= from && x.ExpiresAt < to);

    // A lost-certificate link: every issued certificate of the person (any status but draft).
    public static CertificateWithSpecs AllIssuedForPerson(Guid personId) => ForVerification(x => x.Serial != null && x.PersonId == personId);

    // The certificates issued in a facility's own name, for its portal.
    public static CertificateWithSpecs OfFacility(Guid facilityId, Guid? id = null) =>
        new(x => x.FacilityId == facilityId && (id == null || x.Id == id) && x.Serial != null);

    // The CEO's daily digest: how many are waiting for approval.
    public static CertificateWithSpecs AwaitingApproval() =>
        new(x => x.Versions.Any(v => v.State == CertificateVersionState.PendingApproval));

    private static CertificateWithSpecs ForVerification(Expression<Func<Certificate, bool>> criteria)
    {
        var spec = new CertificateWithSpecs(criteria);
        spec.AddInclude("Enrollment.Cohort");
        // A revoked certificate moved to the recycle bin still answers "revoked" to whoever scans its QR, never
        // "not found". Only drafts (no serial) and revoked certificates can be binned, so nothing else surfaces.
        spec.IncludeDeleted();
        return spec;
    }

    // A live certificate of this template for this enrollment already exists (anything but revoked).
    public static CertificateWithSpecs ForEnrollmentAndTemplate(Guid enrollmentId, Guid templateId) =>
        new(x => x.EnrollmentId == enrollmentId && x.TemplateId == templateId && x.Status != CertificateStatus.Revoked);

    public static CertificateWithSpecs ForEnrollmentsAndTemplate(IReadOnlyCollection<Guid> enrollmentIds, Guid templateId) =>
        new(x => x.EnrollmentId != null && enrollmentIds.Contains(x.EnrollmentId.Value) && x.TemplateId == templateId && x.Status != CertificateStatus.Revoked);

    private CertificateWithSpecs(Expression<Func<Certificate, bool>> criteria)
        : base(criteria)
    {
        AddInclude(x => x.Template!);
        AddInclude(x => x.Person!);
        AddInclude(x => x.Facility!);
        AddInclude(x => x.Versions);
        ApplySplitQuery();
    }

    // Everything a single-certificate action reads or changes, including the program's validity for the expiry date.
    private void AddWorkingIncludes()
    {
        AddInclude(x => x.Template!);
        AddInclude(x => x.Person!);
        AddInclude(x => x.Facility!);
        AddInclude(x => x.Versions);
        AddInclude(x => x.Events);
        AddInclude("Enrollment.Cohort.Program");
        ApplySplitQuery();
    }

    private static Expression<Func<Certificate, bool>> BuildListPredicate(CertificateListFilter f) =>
        x => (f.Status == null || x.Status == f.Status)
            && (f.VersionState == null || x.Versions.Any(v => v.State == f.VersionState))
            && (f.ExpiredBefore == null || (x.Status == CertificateStatus.Issued && x.ExpiresAt != null && x.ExpiresAt < f.ExpiredBefore))
            && (f.ExpiringBetween == null
                || (x.Status == CertificateStatus.Issued && x.ExpiresAt != null
                    && x.ExpiresAt >= f.ExpiringBetween.Value.From && x.ExpiresAt < f.ExpiringBetween.Value.To))
            && (f.TemplateCode == null || x.Template!.TypeCode == f.TemplateCode)
            && (f.CohortId == null || x.Enrollment!.CohortId == f.CohortId)
            && (f.ProgramId == null || x.Enrollment!.Cohort!.ProgramId == f.ProgramId)
            && (f.PersonId == null || x.PersonId == f.PersonId)
            && (f.IssuedFrom == null || x.IssuedAt >= f.IssuedFrom)
            && (f.IssuedTo == null || x.IssuedAt < f.IssuedTo)
            && (!f.CorrectedOnly || x.CurrentVersion > 1)
            && (f.Search == null
                || (x.Serial != null && x.Serial.StartsWith(f.SerialSearch!))
                || x.Person!.SearchText.Contains(f.Search)
                || x.Facility!.SearchText.Contains(f.Search));
}

// Search is normalized (SearchNormalizer) for names; SerialSearch is the upper-cased raw term for serials.
public sealed record CertificateListFilter(
    CertificateStatus? Status,
    CertificateVersionState? VersionState,
    DateTime? ExpiredBefore,
    (DateTime From, DateTime To)? ExpiringBetween,
    string? TemplateCode,
    Guid? CohortId,
    Guid? ProgramId,
    Guid? PersonId,
    DateTime? IssuedFrom,
    DateTime? IssuedTo,
    bool CorrectedOnly,
    string? Search,
    string? SerialSearch);
