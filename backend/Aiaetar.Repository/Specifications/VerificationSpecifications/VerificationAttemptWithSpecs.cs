using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.VerificationSpecifications;

// The verification log is an institute record under quality.view, not owned by a user: no owner parameter.
public class VerificationAttemptWithSpecs : BaseSpecification<VerificationAttempt>
{
    // Newest first; served by the (Result, At) and At indexes.
    public VerificationAttemptWithSpecs(VerificationAttemptFilter filter, PaginationSpecification paging)
        : base(BuildPredicate(filter))
    {
        ApplyOrderByDescending(x => x.At);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    // For counting with the same filter (no paging).
    public VerificationAttemptWithSpecs(VerificationAttemptFilter filter)
        : base(BuildPredicate(filter))
    {
    }

    private static Expression<Func<VerificationAttempt, bool>> BuildPredicate(VerificationAttemptFilter f) =>
        x => (f.Result == null || x.Result == f.Result)
            && (f.CertificateId == null || x.CertificateId == f.CertificateId)
            && (f.From == null || x.At >= f.From)
            && (f.To == null || x.At < f.To);
}

public sealed record VerificationAttemptFilter(VerificationResult? Result, Guid? CertificateId, DateTime? From, DateTime? To);
