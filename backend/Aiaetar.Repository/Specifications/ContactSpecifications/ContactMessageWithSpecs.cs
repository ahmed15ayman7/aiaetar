using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.ContactSpecifications;

public class ContactMessageWithSpecs : BaseSpecification<ContactMessage>
{
    public ContactMessageWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
    }

    // The staff list: newest first, optionally only the ones still waiting, optionally a search over the sender and
    // the message text.
    public ContactMessageWithSpecs(ContactMessageStatus? status, string? search, PaginationSpecification paging)
        : base(BuildPredicate(status, search))
    {
        ApplyOrderByDescending(x => x.CreatedAt);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    // The same filter without paging: used to count what the list would page through.
    public ContactMessageWithSpecs(ContactMessageStatus? status, string? search)
        : base(BuildPredicate(status, search))
    {
    }

    private static Expression<Func<ContactMessage, bool>> BuildPredicate(ContactMessageStatus? status, string? search) =>
        x => (status == null || x.Status == status)
            && (search == null || x.Name.Contains(search) || x.Email.Contains(search)
                || x.Phone.Contains(search) || x.Message.Contains(search));
}
