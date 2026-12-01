using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.AuditSpecifications;
using Aiaetar.Repository.Specifications.IdentitySpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AuditService.Dtos;

namespace Aiaetar.Services.Services.AuditService;

public class AuditService(IUnitOfWork unitOfWork, ILogger<AuditService> logger) : IAuditService
{
    public async Task<ServiceResult<PaginatedResultDto<AuditEntryDto>>> GetAsync(AuditQueryDto query)
    {
        logger.LogInformation("Reading the audit trail ({Entity} {EntityId}, actor {ActorId})", query.Entity, query.EntityId, query.ActorId);
        var filter = new AuditFilter(query.ActorId, query.Action, query.Entity, query.EntityId, query.OperationId,
            query.From?.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc), query.To?.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc));
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var repo = unitOfWork.Repository<AuditEntry, Guid>();
        var entries = await repo.ListAllWithSpecAsync(new AuditEntryWithSpecs(filter, paging));
        var total = await repo.CountWithSpecAsync(new AuditEntryWithSpecs(filter));

        // The page's actors' names in one query (Architecture rule 11).
        var actorIds = entries.Where(e => e.ActorId != null).Select(e => e.ActorId!.Value).Distinct().ToList();
        var names = actorIds.Count == 0
            ? []
            : (await unitOfWork.Repository<User, Guid>().ListAllWithSpecAsync(UserWithSpecs.ByIds(actorIds)))
                .ToDictionary(u => u.Id, u => LocalizedText.Pick(u.FullName, u.FullNameAr));

        return ServiceResult<PaginatedResultDto<AuditEntryDto>>.Ok(new PaginatedResultDto<AuditEntryDto>(entries.Select(e => new AuditEntryDto
        {
            Id = e.Id,
            At = e.At,
            ActorId = e.ActorId,
            ActorName = e.ActorId is { } actor ? names.GetValueOrDefault(actor) : null,
            IpAddress = e.IpAddress,
            OperationId = e.OperationId,
            Action = e.Action,
            Entity = e.Entity,
            EntityId = e.EntityId,
            Changes = e.Changes,
        }).ToList(), paging.PageIndex, paging.PageSize, total));
    }
}
