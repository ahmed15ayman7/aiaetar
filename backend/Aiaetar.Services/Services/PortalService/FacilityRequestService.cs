using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Repository.Specifications.PortalSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Services.PortalService.Dtos;

namespace Aiaetar.Services.Services.PortalService;

// What facilities ask the institute for, from both ends: the facility sends and follows, the institute answers.
public interface IFacilityRequestService
{
    Task<ServiceResult<PaginatedResultDto<FacilityRequestDto>>> ListMineAsync(PortalMember member, int pageIndex, int pageSize);
    Task<ServiceResult<FacilityRequestDto>> CreateAsync(PortalMember member, CreateFacilityRequestDto dto);
    Task<ServiceResult<PaginatedResultDto<FacilityRequestDto>>> GetAllAsync(FacilityRequestQueryDto query);
    Task<ServiceResult<FacilityRequestDto>> AnswerAsync(Guid callerId, Guid id, AnswerFacilityRequestDto dto);
}

public class FacilityRequestService(
    IUnitOfWork unitOfWork,
    IInAppNotificationService inApp,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<FacilityRequestService> logger) : IFacilityRequestService
{
    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public Task<ServiceResult<PaginatedResultDto<FacilityRequestDto>>> ListMineAsync(PortalMember member, int pageIndex, int pageSize)
    {
        var paging = new PaginationSpecification { PageIndex = pageIndex, PageSize = pageSize };
        return PageAsync(new FacilityRequestWithSpecs(member.FacilityId, paging), paging);
    }

    public Task<ServiceResult<PaginatedResultDto<FacilityRequestDto>>> GetAllAsync(FacilityRequestQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        FacilityRequestStatus? status = query.Status is null ? null : Enum.Parse<FacilityRequestStatus>(query.Status, ignoreCase: true);
        return PageAsync(FacilityRequestWithSpecs.ForInstitute(query.FacilityId, status, paging), paging);
    }

    public async Task<ServiceResult<FacilityRequestDto>> CreateAsync(PortalMember member, CreateFacilityRequestDto dto)
    {
        logger.LogInformation("User {UserId} sending a {Kind} request for facility {FacilityId}", member.UserId, dto.Kind, member.FacilityId);
        var now = Now;
        var year = CairoTime.FromUtc(now).Year;
        var facility = (await unitOfWork.Repository<Facility, Guid>().GetByIdAsync(member.FacilityId))!;
        FacilityRequest request;
        await using var transaction = await unitOfWork.BeginTransactionAsync();
        try
        {
            request = new FacilityRequest
            {
                FacilityId = member.FacilityId,
                Number = $"REQ-{year}-{await unitOfWork.NextDocumentSerialAsync("REQ", year):0000}",
                Kind = Enum.Parse<FacilityRequestKind>(dto.Kind, ignoreCase: true),
                Title = dto.Title.Trim(),
                Details = string.IsNullOrWhiteSpace(dto.Details) ? null : dto.Details.Trim(),
                CreatedById = member.UserId,
                CreatedAt = now,
                UpdatedAt = now,
            };
            await unitOfWork.Repository<FacilityRequest, Guid>().AddAsync(request);
            await unitOfWork.Repository<FacilityActivity, Guid>().AddAsync(member.Did("request.sent", $"{request.Number} · {request.Title}", now));
            await inApp.QueueAsync(InAppNotificationEvents.FacilityRequestReceived(request, facility));
            await unitOfWork.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        await inApp.PublishAsync();
        request.Facility = facility;
        return ServiceResult<FacilityRequestDto>.Created(ToDto(request), localizer["FacilityRequests.Sent", request.Number]);
    }

    public async Task<ServiceResult<FacilityRequestDto>> AnswerAsync(Guid callerId, Guid id, AnswerFacilityRequestDto dto)
    {
        logger.LogInformation("User {CallerId} answering facility request {RequestId}: {Status}", callerId, id, dto.Status);
        var request = await unitOfWork.Repository<FacilityRequest, Guid>().GetByIdWithSpecAsync(FacilityRequestWithSpecs.ForInstitute(id));
        if (request is null)
            return ServiceResult<FacilityRequestDto>.NotFound(localizer["FacilityRequests.NotFound"], "FacilityRequests.NotFound");

        request.Status = Enum.Parse<FacilityRequestStatus>(dto.Status, ignoreCase: true);
        request.Reply = string.IsNullOrWhiteSpace(dto.Reply) ? null : dto.Reply.Trim();
        request.HandledById = callerId;
        request.UpdatedAt = Now;
        request.RowVersion = Guid.NewGuid().ToByteArray();
        try
        {
            await unitOfWork.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            return ServiceResult<FacilityRequestDto>.Conflict(localizer["Common.ChangedConcurrently"], "Common.ChangedConcurrently");
        }
        return ServiceResult<FacilityRequestDto>.Ok(ToDto(request), localizer["Records.Updated"]);
    }

    private async Task<ServiceResult<PaginatedResultDto<FacilityRequestDto>>> PageAsync(FacilityRequestWithSpecs spec, PaginationSpecification paging)
    {
        var repo = unitOfWork.Repository<FacilityRequest, Guid>();
        var rows = await repo.ListAllWithSpecAsync(spec);
        return ServiceResult<PaginatedResultDto<FacilityRequestDto>>.Ok(new PaginatedResultDto<FacilityRequestDto>(
            rows.Select(ToDto).ToList(), paging.PageIndex, paging.PageSize, await repo.CountWithSpecAsync(spec)));
    }

    private static FacilityRequestDto ToDto(FacilityRequest request) => new()
    {
        Id = request.Id,
        Number = request.Number,
        FacilityId = request.FacilityId,
        FacilityName = LocalizedText.Pick(request.Facility?.Name ?? string.Empty, request.Facility?.NameAr),
        Kind = request.Kind.ToString(),
        Status = request.Status.ToString(),
        Title = request.Title,
        Details = request.Details,
        Reply = request.Reply,
        CreatedAt = request.CreatedAt,
        UpdatedAt = request.UpdatedAt,
    };
}
