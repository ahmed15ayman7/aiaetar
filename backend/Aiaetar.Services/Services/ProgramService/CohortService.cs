using Microsoft.Extensions.DependencyInjection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Repository.Specifications.PeopleSpecifications;
using Aiaetar.Repository.Specifications.ProgramSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService.Dtos;
using Aiaetar.Services.Services.StepUpService;

namespace Aiaetar.Services.Services.ProgramService;

public class CohortService(
    IUnitOfWork unitOfWork,
    IStepUpService stepUp,
    [FromKeyedServices(DataEnvironment.DataCache)] IDistributedCache cache,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<CohortService> logger) : ICohortService
{
    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<PaginatedResultDto<CohortProfileDto>>> GetAllAsync(CohortQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var spec = new CohortWithSpecs(new CohortListFilter(
            query.ProgramId,
            query.Type is null ? null : Enum.Parse<CohortType>(query.Type, true),
            query.Status is null ? null : Enum.Parse<CohortStatus>(query.Status, true),
            query.TrainerId,
            query.From,
            query.To,
            query.ReceiptWaiting,
            query.Linked), paging);
        var repo = unitOfWork.Repository<Cohort, Guid>();
        var cohorts = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);
        var counts = await CountsAsync(cohorts.Select(c => c.Id).ToList());

        return ServiceResult<PaginatedResultDto<CohortProfileDto>>.Ok(new PaginatedResultDto<CohortProfileDto>(
            cohorts.Select(c => c.ToProfileDto(counts.GetValueOrDefault(c.Id))).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<CohortDetailsDto>> GetDetailsAsync(Guid id)
    {
        var cohort = await LoadAsync(id);
        return cohort is null ? NotFound(id) : ServiceResult<CohortDetailsDto>.Ok(cohort.ToDetailsDto(await CountAsync(id)));
    }

    public async Task<ServiceResult<CohortDetailsDto>> CreateAsync(CreateCohortDto dto)
    {
        logger.LogInformation("Creating a cohort of program {ProgramId}", dto.ProgramId);
        var program = await unitOfWork.Repository<TrainingProgram, Guid>().GetByIdWithSpecAsync(new ProgramWithSpecs(dto.ProgramId));
        if (program is null)
            return ServiceResult<CohortDetailsDto>.NotFound(localizer["Programs.NotFound"], "Programs.NotFound");

        if (await CheckTrainersAsync(dto.TrainerIds) is { } trainerError)
            return trainerError;
        if (dto.FacilityId is { } facilityId && !await unitOfWork.Repository<Facility, Guid>().ExistsAsync(facilityId))
            return ServiceResult<CohortDetailsDto>.Fail(localizer["Facilities.NotFound"], "Facilities.NotFound");

        // "{program}-{year}-{nn}": the next number after the highest used for this program this year.
        var year = dto.StartDate.Year;
        var used = await unitOfWork.Repository<Cohort, Guid>().ListAllWithSpecAsync(CohortWithSpecs.ForProgramYear(program.Id, year));
        var next = used.Select(c => int.TryParse(c.Code[(c.Code.LastIndexOf('-') + 1)..], out var n) ? n : 0).DefaultIfEmpty(0).Max() + 1;

        var now = Now;
        var cohort = new Cohort { ProgramId = program.Id, Code = $"{program.Code}-{year}-{next:00}", CreatedAt = now };
        Apply(cohort, dto, now);
        cohort.Trainers = dto.TrainerIds.Distinct().Select(personId => new CohortTrainer { PersonId = personId, CreatedAt = now, UpdatedAt = now }).ToList();

        await unitOfWork.Repository<Cohort, Guid>().AddAsync(cohort);
        await unitOfWork.SaveChangesAsync();
        await ProgramService.InvalidatePublicCatalogAsync(cache);

        var created = await LoadAsync(cohort.Id);
        return ServiceResult<CohortDetailsDto>.Created(created!.ToDetailsDto(0), localizer["Cohorts.Created"]);
    }

    public async Task<ServiceResult<CohortDetailsDto>> UpdateAsync(Guid id, UpdateCohortDto dto)
    {
        logger.LogInformation("Updating cohort {CohortId}", id);
        var cohort = await LoadAsync(id);
        if (cohort is null)
            return NotFound(id);

        var enrolled = await CountAsync(id);
        var type = Enum.Parse<CohortType>(dto.Type, true);
        if (type != cohort.Type && enrolled > 0)
            return ServiceResult<CohortDetailsDto>.Conflict(localizer["Cohorts.TypeLocked"], "Cohorts.TypeLocked");

        if (dto.Capacity is { } capacity && capacity < enrolled)
            return ServiceResult<CohortDetailsDto>.Fail(localizer["Cohorts.CapacityBelowEnrolled", enrolled], "Cohorts.CapacityBelowEnrolled");

        if (await CheckTrainersAsync(dto.TrainerIds) is { } trainerError)
            return trainerError;
        if (dto.FacilityId is { } facilityId && !await unitOfWork.Repository<Facility, Guid>().ExistsAsync(facilityId))
            return ServiceResult<CohortDetailsDto>.Fail(localizer["Facilities.NotFound"], "Facilities.NotFound");

        if (await LeaveFacilityAsync(cohort, type == CohortType.Contract ? dto.FacilityId : null) is { } facilityError)
            return facilityError;

        var now = Now;
        Apply(cohort, dto, now);

        var wanted = dto.TrainerIds.ToHashSet();
        foreach (var trainer in cohort.Trainers.Where(t => !wanted.Contains(t.PersonId)).ToList())
            cohort.Trainers.Remove(trainer);
        foreach (var personId in wanted.Where(p => cohort.Trainers.All(t => t.PersonId != p)))
            cohort.Trainers.Add(new CohortTrainer { PersonId = personId, CreatedAt = now, UpdatedAt = now });

        if (!await SaveWithConcurrencyAsync(cohort))
            return ServiceResult<CohortDetailsDto>.Conflict(localizer["Common.ChangedConcurrently"], "Common.ChangedConcurrently");
        await ProgramService.InvalidatePublicCatalogAsync(cache);

        var reloaded = await LoadAsync(id);
        return ServiceResult<CohortDetailsDto>.Ok(reloaded!.ToDetailsDto(enrolled), localizer["Cohorts.Updated"]);
    }

    public async Task<ServiceResult<CohortDetailsDto>> LinkFacilityAsync(Guid callerId, Guid id, LinkCohortFacilityDto dto)
    {
        logger.LogInformation("User {CallerId} linking cohort {CohortId} to facility {FacilityId}", callerId, id, dto.FacilityId);
        var cohort = await LoadAsync(id);
        if (cohort is null)
            return NotFound(id);
        if (cohort.Type != CohortType.Contract)
            return ServiceResult<CohortDetailsDto>.Fail(localizer["Cohorts.NotContract"], "Cohorts.NotContract");

        var facility = dto.FacilityId is { } facilityId ? await unitOfWork.Repository<Facility, Guid>().GetByIdAsync(facilityId) : null;
        if (dto.FacilityId is not null && facility is null)
            return ServiceResult<CohortDetailsDto>.Fail(localizer["Facilities.NotFound"], "Facilities.NotFound");
        if (await LeaveFacilityAsync(cohort, facility?.Id) is { } facilityError)
            return facilityError;

        cohort.FacilityId = facility?.Id;
        // Unlinked, the cohort keeps the names it prints.
        if (facility is not null)
            (cohort.FacilityName, cohort.FacilityNameAr) = (facility.Name, facility.NameAr);
        cohort.UpdatedAt = Now;
        return await SaveWithConcurrencyAsync(cohort)
            ? ServiceResult<CohortDetailsDto>.Ok(cohort.ToDetailsDto(await CountAsync(id)), localizer["Cohorts.Updated"])
            : ServiceResult<CohortDetailsDto>.Conflict(localizer["Common.ChangedConcurrently"], "Common.ChangedConcurrently");
    }

    // What one facility put on a cohort must never show in another's portal: its receipt keeps the cohort where it is,
    // and its departments and the note sent to it go when the cohort moves.
    private async Task<ServiceResult<CohortDetailsDto>?> LeaveFacilityAsync(Cohort cohort, Guid? next)
    {
        if (cohort.FacilityId is null || cohort.FacilityId == next)
            return null;
        if (cohort.ContractReceiptFileId is not null)
        {
            logger.LogWarning("Cohort {CohortId} holds a receipt of facility {FacilityId} and cannot move", cohort.Id, cohort.FacilityId);
            return ServiceResult<CohortDetailsDto>.Conflict(localizer["Cohorts.HasFacilityReceipt"], "Cohorts.HasFacilityReceipt");
        }

        cohort.ContractReceiptRejection = null;
        foreach (var enrollment in await unitOfWork.Repository<Enrollment, Guid>().ListAllWithSpecForUpdateAsync(EnrollmentWithSpecs.AllInCohort(cohort.Id)))
            enrollment.DepartmentId = null;
        return null;
    }

    public async Task<ServiceResult<CohortDetailsDto>> ConfirmContractPaymentAsync(Guid callerId, Guid id, ConfirmContractPaymentDto dto)
    {
        logger.LogInformation("User {CallerId} confirming the contract payment of cohort {CohortId}", callerId, id);
        var cohort = await LoadAsync(id);
        if (cohort is null)
            return NotFound(id);

        if (cohort.Type != CohortType.Contract)
            return ServiceResult<CohortDetailsDto>.Fail(localizer["Cohorts.NotContract"], "Cohorts.NotContract");

        if (cohort.ContractPaid)
            return ServiceResult<CohortDetailsDto>.Conflict(localizer["Cohorts.ContractAlreadyPaid"], "Cohorts.ContractAlreadyPaid");

        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified.AsFailure<CohortDetailsDto>();

        var now = Now;
        cohort.ContractPaid = true;
        cohort.ContractPaymentRef = dto.PaymentRef.Trim();
        cohort.ContractPaymentConfirmedById = callerId;
        cohort.ContractPaymentConfirmedAt = now;
        cohort.UpdatedAt = now;

        // The cohort flag and its enrollments change together or not at all (Architecture rule 7).
        await using var transaction = await unitOfWork.BeginTransactionAsync();
        try
        {
            var saved = await SaveWithConcurrencyAsync(cohort);
            if (!saved)
            {
                await transaction.RollbackAsync();
                return ServiceResult<CohortDetailsDto>.Conflict(localizer["Common.ChangedConcurrently"], "Common.ChangedConcurrently");
            }

            var covered = await unitOfWork.ConfirmContractEnrollmentsAsync(id, callerId, now);
            await transaction.CommitAsync();
            logger.LogInformation("Contract payment of cohort {CohortId} confirmed; {Count} enrollments marked paid", id, covered);
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        var reloaded = await LoadAsync(id);
        return ServiceResult<CohortDetailsDto>.Ok(reloaded!.ToDetailsDto(await CountAsync(id)), localizer["Cohorts.ContractPaid"]);
    }

    public async Task<ServiceResult<CohortDetailsDto>> RejectContractReceiptAsync(Guid callerId, Guid id, RejectContractReceiptDto dto)
    {
        logger.LogInformation("User {CallerId} sending back the contract receipt of cohort {CohortId}", callerId, id);
        var cohort = await LoadAsync(id);
        if (cohort is null)
            return NotFound(id);
        if (cohort.ContractPaid || cohort.ContractReceiptAt is null)
            return ServiceResult<CohortDetailsDto>.Conflict(localizer["Cohorts.NoReceipt"], "Cohorts.NoReceipt");

        cohort.ContractReceiptFileId = null;
        cohort.ContractReceiptRef = null;
        cohort.ContractReceiptAt = null;
        cohort.ContractReceiptRejection = dto.Reason.Trim();
        cohort.UpdatedAt = Now;
        return await SaveWithConcurrencyAsync(cohort)
            ? ServiceResult<CohortDetailsDto>.Ok(cohort.ToDetailsDto(await CountAsync(id)), localizer["Cohorts.ReceiptRejected"])
            : ServiceResult<CohortDetailsDto>.Conflict(localizer["Common.ChangedConcurrently"], "Common.ChangedConcurrently");
    }

    private void Apply(Cohort cohort, CohortFieldsDto dto, DateTime now)
    {
        cohort.Type = Enum.Parse<CohortType>(dto.Type, true);
        cohort.Status = Enum.Parse<CohortStatus>(dto.Status, true);
        cohort.StartDate = dto.StartDate;
        cohort.EndDate = dto.EndDate;
        cohort.Location = dto.Location?.Trim();
        cohort.LocationAr = dto.LocationAr?.Trim();
        cohort.Capacity = dto.Capacity;
        var contract = cohort.Type == CohortType.Contract;
        cohort.Fee = contract ? null : dto.Fee;
        cohort.FacilityName = contract ? dto.FacilityName?.Trim() : null;
        cohort.FacilityNameAr = contract ? dto.FacilityNameAr?.Trim() : null;
        cohort.FacilityId = contract ? dto.FacilityId : null;
        cohort.ContractAmount = contract ? dto.ContractAmount : null;
        cohort.UpdatedAt = now;
    }

    private async Task<ServiceResult<CohortDetailsDto>?> CheckTrainersAsync(List<Guid> trainerIds)
    {
        if (trainerIds.Count == 0)
            return null;

        var ids = trainerIds.Distinct().ToList();
        var people = await unitOfWork.Repository<Person, Guid>().ListAllWithSpecAsync(PersonWithSpecs.ByIds(ids));
        var trainers = people.Where(p => p.Roles.Any(r => r.Role == PersonRoleType.Trainer)).Select(p => p.Id).ToHashSet();
        if (ids.All(trainers.Contains))
            return null;

        logger.LogWarning("Cohort trainers include people without the Trainer role");
        return ServiceResult<CohortDetailsDto>.Fail(localizer["Cohorts.InvalidTrainer"], "Cohorts.InvalidTrainer");
    }

    // P2: bump the token so a second writer working from the old row fails instead of overwriting.
    private async Task<bool> SaveWithConcurrencyAsync(Cohort cohort)
    {
        cohort.RowVersion = Guid.NewGuid().ToByteArray();
        try
        {
            await unitOfWork.SaveChangesAsync();
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            logger.LogWarning("Cohort {CohortId} changed concurrently", cohort.Id);
            return false;
        }
    }

    private Task<Cohort?> LoadAsync(Guid id) => unitOfWork.Repository<Cohort, Guid>().GetByIdWithSpecAsync(new CohortWithSpecs(id));

    private async Task<int> CountAsync(Guid cohortId) => (await CountsAsync([cohortId])).GetValueOrDefault(cohortId);

    private async Task<Dictionary<Guid, int>> CountsAsync(IReadOnlyCollection<Guid> cohortIds) =>
        cohortIds.Count == 0
            ? []
            : (await unitOfWork.Repository<Enrollment, Guid>().ListAllWithSpecAsync(EnrollmentWithSpecs.ForCohorts(cohortIds)))
                .GroupBy(e => e.CohortId).ToDictionary(g => g.Key, g => g.Count());

    private ServiceResult<CohortDetailsDto> NotFound(Guid id)
    {
        logger.LogWarning("Cohort {CohortId} not found", id);
        return ServiceResult<CohortDetailsDto>.NotFound(localizer["Cohorts.NotFound"], "Cohorts.NotFound");
    }

    // A cohort with enrollments is refused by their Restrict key; its trainer assignments go with it.
    public async Task<ServiceResult> DeleteAsync(Guid id)
    {
        var result = await unitOfWork.DeleteAsync(await unitOfWork.Repository<Cohort, Guid>().GetByIdAsync(id), "Cohorts.NotFound", localizer);
        if (result.Success)
            await ProgramService.InvalidatePublicCatalogAsync(cache);
        return result;
    }
}
