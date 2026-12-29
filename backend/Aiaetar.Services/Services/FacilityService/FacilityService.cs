using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.FacilitySpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.FacilityService.Dtos;
using Aiaetar.Services.Services.FileService;

namespace Aiaetar.Services.Services.FacilityService;

public class FacilityService(
    IUnitOfWork unitOfWork,
    IFileService fileService,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<FacilityService> logger) : IFacilityService
{
    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<PaginatedResultDto<FacilityProfileDto>>> GetAllAsync(FacilityQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var filter = new FacilityListFilter(query.Search?.Trim().ToLowerInvariant(), query.IsActive);
        var spec = new FacilityWithSpecs(filter, paging);
        var repo = unitOfWork.Repository<Facility, Guid>();

        var facilities = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);

        return ServiceResult<PaginatedResultDto<FacilityProfileDto>>.Ok(new PaginatedResultDto<FacilityProfileDto>(
            facilities.Select(f => f.ToProfileDto()).ToList(),
            paging.PageIndex,
            paging.PageSize,
            total));
    }

    public async Task<ServiceResult<FacilityDetailsDto>> GetDetailsAsync(Guid id)
    {
        var facility = await unitOfWork.Repository<Facility, Guid>().GetByIdWithSpecAsync(new FacilityWithSpecs(id));
        return facility is null
            ? NotFound(id)
            : ServiceResult<FacilityDetailsDto>.Ok(facility.ToDetailsDto());
    }

    public async Task<ServiceResult<FacilityDetailsDto>> CreateAsync(Guid callerId, CreateFacilityDto dto)
    {
        logger.LogInformation("User {CallerId} registering facility {FacilityName}", callerId, dto.Name);

        var register = NormalizeRegister(dto.CommercialRegister);
        if (register is not null && await FindByRegisterAsync(register) is not null)
            return Duplicate();
        if (await HoldingMissingAsync(dto))
            return HoldingNotFound();

        var now = Now;
        var facility = new Facility
        {
            Name = dto.Name.Trim(),
            CreatedById = callerId,
            CreatedAt = now,
            UpdatedAt = now,
        };
        Apply(facility, dto, register, callerId, now);

        var repo = unitOfWork.Repository<Facility, Guid>();
        await repo.AddAsync(facility);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Facility {FacilityId} registered", facility.Id);
        return ServiceResult<FacilityDetailsDto>.Created(facility.ToDetailsDto(), localizer["Facilities.Created"]);
    }

    public async Task<ServiceResult<FacilityDetailsDto>> UpdateAsync(Guid callerId, Guid id, UpdateFacilityDto dto)
    {
        logger.LogInformation("User {CallerId} updating facility {FacilityId}", callerId, id);

        var repo = unitOfWork.Repository<Facility, Guid>();
        var facility = await repo.GetByIdWithSpecAsync(new FacilityWithSpecs(id));
        if (facility is null)
            return NotFound(id);

        var register = NormalizeRegister(dto.CommercialRegister);
        if (register is not null && await FindByRegisterAsync(register) is { } other && other.Id != id)
            return Duplicate();
        if (await HoldingMissingAsync(dto))
            return HoldingNotFound();

        Apply(facility, dto, register, callerId, Now);
        repo.Update(facility);
        await unitOfWork.SaveChangesAsync();

        return ServiceResult<FacilityDetailsDto>.Ok(facility.ToDetailsDto(), localizer["Facilities.Updated"]);
    }

    public async Task<ServiceResult<FacilityDetailsDto>> UploadLogoAsync(Guid callerId, Guid id, Stream content, string? originalName)
    {
        var repo = unitOfWork.Repository<Facility, Guid>();
        if (await repo.GetByIdWithSpecAsync(new FacilityWithSpecs(id)) is not { } facility)
            return NotFound(id);

        var staged = await fileService.StageUploadAsync(FileBucket.Logos, content, originalName, callerId);
        if (!staged.Success)
            return staged.AsFailure<FacilityDetailsDto>();

        facility.LogoFileId = staged.Data!.Id;
        facility.UpdatedById = callerId;
        facility.UpdatedAt = Now;
        repo.Update(facility);
        await unitOfWork.SaveChangesAsync();
        logger.LogInformation("Facility {FacilityId} logo replaced by {CallerId}", id, callerId);
        return ServiceResult<FacilityDetailsDto>.Ok(facility.ToDetailsDto(), localizer["Records.Updated"]);
    }

    public async Task<ServiceResult<HoldingDto>> UploadHoldingLogoAsync(Guid callerId, Guid id, Stream content, string? originalName)
    {
        var repo = unitOfWork.Repository<Holding, Guid>();
        if (await repo.GetByIdAsync(id) is not { } holding)
            return ServiceResult<HoldingDto>.NotFound(localizer["Holdings.NotFound"], "Holdings.NotFound");

        var staged = await fileService.StageUploadAsync(FileBucket.Logos, content, originalName, callerId);
        if (!staged.Success)
            return staged.AsFailure<HoldingDto>();

        holding.LogoFileId = staged.Data!.Id;
        holding.UpdatedAt = Now;
        repo.Update(holding);
        await unitOfWork.SaveChangesAsync();
        logger.LogInformation("Holding {HoldingId} logo replaced by {CallerId}", id, callerId);
        return ServiceResult<HoldingDto>.Ok(holding.ToDto(), localizer["Records.Updated"]);
    }

    // Retiring, not deleting: certificates issued in the facility's name keep pointing at it.
    public async Task<ServiceResult<FacilityDetailsDto>> DeactivateAsync(Guid callerId, Guid id)
    {
        logger.LogInformation("User {CallerId} retiring facility {FacilityId}", callerId, id);

        var repo = unitOfWork.Repository<Facility, Guid>();
        var facility = await repo.GetByIdWithSpecAsync(new FacilityWithSpecs(id));
        if (facility is null)
            return NotFound(id);

        if (!facility.IsActive)
        {
            logger.LogWarning("Facility {FacilityId} is already retired", id);
            return ServiceResult<FacilityDetailsDto>.Conflict(localizer["Facilities.AlreadyInactive"], "Facilities.AlreadyInactive");
        }

        facility.IsActive = false;
        facility.UpdatedById = callerId;
        facility.UpdatedAt = Now;
        repo.Update(facility);
        await unitOfWork.SaveChangesAsync();

        return ServiceResult<FacilityDetailsDto>.Ok(facility.ToDetailsDto(), localizer["Facilities.Deactivated"]);
    }

    public async Task<ServiceResult<IReadOnlyList<HoldingDto>>> ListHoldingsAsync() =>
        ServiceResult<IReadOnlyList<HoldingDto>>.Ok((await unitOfWork.Repository<Holding, Guid>().ListAllAsync())
            .Select(h => h.ToDto()).OrderBy(h => h.Name, StringComparer.CurrentCulture).ToList());

    public async Task<ServiceResult<HoldingDto>> CreateHoldingAsync(CreateHoldingDto dto)
    {
        var name = dto.Name.Trim();
        var repo = unitOfWork.Repository<Holding, Guid>();
        if ((await repo.ListAllAsync()).Any(h => string.Equals(h.Name, name, StringComparison.OrdinalIgnoreCase)))
            return ServiceResult<HoldingDto>.Conflict(localizer["Holdings.Exists"], "Holdings.Exists");
        var now = Now;
        var holding = new Holding { Name = name, NameAr = string.IsNullOrWhiteSpace(dto.NameAr) ? null : dto.NameAr.Trim(), CreatedAt = now, UpdatedAt = now };
        await repo.AddAsync(holding);
        await unitOfWork.SaveChangesAsync();
        logger.LogInformation("Holding {HoldingId} added", holding.Id);
        return ServiceResult<HoldingDto>.Created(holding.ToDto(), localizer["Holdings.Created"]);
    }

    private async Task<bool> HoldingMissingAsync(CreateFacilityDto dto) =>
        dto.HoldingId is { } id && !await unitOfWork.Repository<Holding, Guid>().ExistsAsync(id);

    private ServiceResult<FacilityDetailsDto> HoldingNotFound() =>
        ServiceResult<FacilityDetailsDto>.Fail(localizer["Holdings.NotFound"], "Holdings.NotFound");

    private void Apply(Facility facility, CreateFacilityDto dto, string? register, Guid callerId, DateTime now)
    {
        facility.Name = dto.Name.Trim();
        facility.NameAr = dto.NameAr?.Trim();
        facility.CommercialRegister = register;
        facility.Activity = dto.Activity?.Trim();
        facility.ActivityAr = dto.ActivityAr?.Trim();
        facility.Sites = dto.Sites?.Trim();
        facility.SitesAr = dto.SitesAr?.Trim();
        facility.Email = dto.Email?.Trim().ToLowerInvariant();
        facility.Phone = dto.Phone?.Trim();
        facility.Address = dto.Address?.Trim();
        facility.AddressAr = dto.AddressAr?.Trim();
        facility.HoldingId = dto.HoldingId;
        facility.ContractNumber = string.IsNullOrWhiteSpace(dto.ContractNumber) ? null : dto.ContractNumber.Trim();
        facility.ContractStartsOn = dto.ContractStartsOn;
        facility.ContractEndsOn = dto.ContractEndsOn;
        if (dto is UpdateFacilityDto update)
            facility.IsActive = update.IsActive;
        facility.SearchText = FacilityMappings.BuildSearchText(
            facility.Name, facility.NameAr, facility.CommercialRegister, facility.Activity, facility.ActivityAr, facility.Email);
        facility.UpdatedById = callerId;
        facility.UpdatedAt = now;
    }

    private Task<Facility?> FindByRegisterAsync(string register) =>
        unitOfWork.Repository<Facility, Guid>().GetByIdWithSpecAsync(FacilityWithSpecs.ByCommercialRegister(register));

    private static string? NormalizeRegister(string? register) =>
        string.IsNullOrWhiteSpace(register) ? null : register.Trim().ToUpperInvariant();

    private ServiceResult<FacilityDetailsDto> NotFound(Guid id)
    {
        logger.LogWarning("Facility {FacilityId} not found", id);
        return ServiceResult<FacilityDetailsDto>.NotFound(localizer["Facilities.NotFound"], "Facilities.NotFound");
    }

    private ServiceResult<FacilityDetailsDto> Duplicate()
    {
        logger.LogWarning("A facility already uses this commercial register");
        return ServiceResult<FacilityDetailsDto>.Conflict(
            localizer["Facilities.DuplicateCommercialRegister"], "Facilities.DuplicateCommercialRegister");
    }

    // A facility certificates or badges name is refused by their Restrict keys: it is retired instead.
    public async Task<ServiceResult> DeleteAsync(Guid id) =>
        await unitOfWork.DeleteAsync(await unitOfWork.Repository<Facility, Guid>().GetByIdAsync(id), "Facilities.NotFound", localizer);
}
