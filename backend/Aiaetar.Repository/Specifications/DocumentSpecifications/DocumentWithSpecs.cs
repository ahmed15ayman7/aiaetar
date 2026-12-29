using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.DocumentSpecifications;

// The document register is institute-wide, managed under documents.* permissions.
public class DocumentWithSpecs : BaseSpecification<Document>
{
    public DocumentWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
    }

    public DocumentWithSpecs(DocumentListFilter filter, PaginationSpecification paging)
        : base(BuildListPredicate(filter))
    {
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
        ApplyOrderByDescending(x => x.CreatedAt);
    }

    private DocumentWithSpecs(Expression<Func<Document, bool>> criteria)
        : base(criteria)
    {
    }

    public static DocumentWithSpecs ByVerifyCode(string verifyCode) => new(x => x.VerifyCode == verifyCode);

    // Deleted documents included: their codes stay taken.
    public static DocumentWithSpecs HoldingVerifyCode(string verifyCode)
    {
        var spec = new DocumentWithSpecs(x => x.VerifyCode == verifyCode);
        spec.IncludeDeleted();
        return spec;
    }

    private static Expression<Func<Document, bool>> BuildListPredicate(DocumentListFilter f) =>
        x => (f.Kind == null || x.Kind == f.Kind)
            && (f.Status == null || x.Status == f.Status)
            && (f.PersonId == null || x.HolderPersonId == f.PersonId)
            && (f.FacilityId == null || x.HolderFacilityId == f.FacilityId)
            && (f.Search == null || x.Number!.Contains(f.Search) || x.VerifyCode == f.Search
                || x.HolderName.Contains(f.Search) || x.HolderNameAr!.Contains(f.Search) || x.Title.Contains(f.Search));
}

public sealed record DocumentListFilter(DocumentKind? Kind, DocumentStatus? Status, Guid? PersonId, Guid? FacilityId, string? Search);
