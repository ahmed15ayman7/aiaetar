using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.AuditSpecifications;

// The audit trail is an institute record under audit.view, not owned by a user: no owner parameter.
public class AuditEntryWithSpecs : BaseSpecification<AuditEntry>
{
    // Newest first. Served by the At, (Entity, EntityId, At), (ActorId, At) and OperationId indexes.
    public AuditEntryWithSpecs(AuditFilter filter, PaginationSpecification paging)
        : base(BuildPredicate(filter))
    {
        ApplyOrderByDescending(x => x.At);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    public AuditEntryWithSpecs(AuditFilter filter)
        : base(BuildPredicate(filter))
    {
    }

    private static Expression<Func<AuditEntry, bool>> BuildPredicate(AuditFilter f) =>
        x => (f.ActorId == null || x.ActorId == f.ActorId)
            && (f.Action == null || x.Action == f.Action)
            && (f.Entity == null || x.Entity == f.Entity)
            && (f.EntityId == null || x.EntityId == f.EntityId)
            && (f.OperationId == null || x.OperationId == f.OperationId)
            && (f.From == null || x.At >= f.From)
            && (f.To == null || x.At < f.To);
}

public sealed record AuditFilter(Guid? ActorId, string? Action, string? Entity, string? EntityId, string? OperationId, DateTime? From, DateTime? To);
