using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.AssessmentSpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AssessmentService.Dtos;

namespace Aiaetar.Services.Services.AssessmentService;

public class FindingService(
    IUnitOfWork unitOfWork,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<FindingService> logger) : IFindingService
{
    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;
    private DateOnly Today => DateOnly.FromDateTime(CairoTime.FromUtc(Now));

    public async Task<ServiceResult<PaginatedResultDto<FindingDto>>> GetAllAsync(Guid callerId, FindingQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var spec = new QualityFindingWithSpecs(new FindingListFilter(
            query.FacilityId,
            Enum.TryParse<FindingClass>(query.Class, ignoreCase: true, out var kind) ? kind : null,
            Enum.TryParse<FindingStatus>(query.Status, ignoreCase: true, out var status) ? status : null,
            query.Search?.Trim()), paging);
        var repo = unitOfWork.Repository<QualityFinding, Guid>();

        var findings = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);
        return ServiceResult<PaginatedResultDto<FindingDto>>.Ok(new PaginatedResultDto<FindingDto>(
            findings.Select(f => f.ToDto(callerId, Today)).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<FindingDto>> GetDetailsAsync(Guid callerId, Guid id) =>
        await LoadAsync(id) is { } finding ? ServiceResult<FindingDto>.Ok(finding.ToDto(callerId, Today)) : NotFound(id);

    public async Task<ServiceResult<FindingDto>> CreateAsync(Guid callerId, CreateFindingDto dto)
    {
        logger.LogInformation("User {CallerId} recording a {Class} finding for facility {FacilityId}", callerId, dto.Class, dto.FacilityId);
        if (!await unitOfWork.Repository<Facility, Guid>().ExistsAsync(dto.FacilityId))
            return Fail("Facilities.NotFound", 404);

        if (dto.AssessmentId is { } assessmentId)
        {
            var assessment = await unitOfWork.Repository<FacilityAssessment, Guid>().GetByIdAsync(assessmentId);
            if (assessment is null || assessment.FacilityId != dto.FacilityId)
                return Fail("Assessments.NotFound", 404);
            if (assessment.Status != AssessmentStatus.Draft)
                return Fail("Assessments.NotDraft", 409);
        }

        var kind = Enum.Parse<FindingClass>(dto.Class, ignoreCase: true);
        var prefix = kind switch { FindingClass.Observation => "OBS", FindingClass.Opportunity => "OFI", _ => "NCR" };
        var now = Now;
        Guid id;
        await using var transaction = await unitOfWork.BeginTransactionAsync();
        try
        {
            var serial = await unitOfWork.NextDocumentSerialAsync(prefix, Today.Year);
            var finding = new QualityFinding
            {
                FacilityId = dto.FacilityId,
                AssessmentId = dto.AssessmentId,
                ItemPosition = dto.ItemPosition,
                Number = $"{prefix}-{Today.Year}-{serial:0000}",
                Class = kind,
                Requirement = dto.Requirement.Trim(),
                Evidence = dto.Evidence.Trim(),
                Responsible = dto.Responsible.Trim(),
                DueOn = dto.DueOn,
                CreatedById = callerId,
                CreatedAt = now,
                UpdatedAt = now,
            };
            await unitOfWork.Repository<QualityFinding, Guid>().AddAsync(finding);
            await unitOfWork.SaveChangesAsync();
            await transaction.CommitAsync();
            id = finding.Id;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        var saved = (await LoadAsync(id))!;
        return ServiceResult<FindingDto>.Created(saved.ToDto(callerId, Today), localizer["Findings.Created", saved.Number]);
    }

    public async Task<ServiceResult<FindingDto>> UpdateAsync(Guid callerId, Guid id, UpdateFindingDto dto)
    {
        var finding = await LoadAsync(id);
        if (finding is null)
            return NotFound(id);
        if (finding.Status != FindingStatus.Open)
            return Fail("Findings.NotOpen", 409);
        if (dto.DueOn is null && finding.Class is (FindingClass.Major or FindingClass.Minor))
            return Fail("Findings.DueRequired", 400);

        finding.Requirement = dto.Requirement.Trim();
        finding.Evidence = dto.Evidence.Trim();
        finding.Responsible = dto.Responsible.Trim();
        finding.DueOn = dto.DueOn;
        return await SaveAsync(callerId, finding, "Findings.Saved");
    }

    public async Task<ServiceResult<FindingDto>> ResolveAsync(Guid callerId, Guid id, ResolveFindingDto dto)
    {
        var finding = await LoadAsync(id);
        if (finding is null)
            return NotFound(id);
        if (finding.Status != FindingStatus.Open)
            return Fail("Findings.NotOpen", 409);
        if (!await unitOfWork.Repository<StoredFile, Guid>().ExistsAsync(dto.FileId))
            return Fail("Files.NotFound", 400);

        finding.Status = FindingStatus.AwaitingVerification;
        finding.Resolution = dto.Resolution.Trim();
        finding.ResolutionFileId = dto.FileId;
        finding.ResolvedById = callerId;
        finding.ResolvedAt = Now;
        finding.VerificationNote = null;
        return await SaveAsync(callerId, finding, "Findings.Resolved");
    }

    public async Task<ServiceResult<FindingDto>> VerifyAsync(Guid callerId, Guid id, VerifyFindingDto dto)
    {
        logger.LogInformation("User {CallerId} verifying finding {FindingId}: effective {Effective}", callerId, id, dto.Effective);
        var finding = await LoadAsync(id);
        if (finding is null)
            return NotFound(id);
        if (finding.Status == FindingStatus.Open || (finding.Status == FindingStatus.Closed && dto.Effective))
            return Fail("Findings.NotAwaitingVerification", 409);

        // The report's rule: an independent verification. Reopening your own fix is always allowed.
        if (dto.Effective && finding.ResolvedById == callerId)
            return Fail("Findings.SelfVerification", 403);

        finding.Status = dto.Effective ? FindingStatus.Closed : FindingStatus.Open;
        finding.ClosedAt = dto.Effective ? Now : null;
        finding.VerifiedById = callerId;
        finding.VerificationNote = string.IsNullOrWhiteSpace(dto.Note) ? null : dto.Note.Trim();
        return await SaveAsync(callerId, finding, dto.Effective ? "Findings.Closed" : "Findings.Reopened");
    }

    // Only a finding recorded by mistake: still open, and not part of an assessment that was submitted.
    public async Task<ServiceResult> DeleteAsync(Guid id)
    {
        var finding = await LoadAsync(id);
        if (finding is null)
            return ServiceResult.NotFound(localizer["Findings.NotFound"], "Findings.NotFound");
        if (finding.Status != FindingStatus.Open || finding.ResolvedAt is not null || finding.Assessment is { Status: not AssessmentStatus.Draft })
            return ServiceResult.Conflict(localizer["Records.NotDeletable"], "Records.NotDeletable");

        logger.LogInformation("Deleting finding {Number}", finding.Number);
        unitOfWork.Repository<QualityFinding, Guid>().Delete(finding);
        await unitOfWork.SaveChangesAsync();
        return ServiceResult.Ok(localizer["Findings.Deleted"]);
    }

    private async Task<ServiceResult<FindingDto>> SaveAsync(Guid callerId, QualityFinding finding, string messageKey)
    {
        finding.UpdatedAt = Now;
        finding.RowVersion = Guid.NewGuid().ToByteArray();
        try
        {
            await unitOfWork.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            unitOfWork.ClearTracking();
            return Fail("Common.ChangedConcurrently", 409);
        }

        return ServiceResult<FindingDto>.Ok(finding.ToDto(callerId, Today), localizer[messageKey, finding.Number]);
    }

    private Task<QualityFinding?> LoadAsync(Guid id) =>
        unitOfWork.Repository<QualityFinding, Guid>().GetByIdWithSpecAsync(new QualityFindingWithSpecs(id));

    private ServiceResult<FindingDto> NotFound(Guid id)
    {
        logger.LogWarning("Finding {FindingId} not found", id);
        return ServiceResult<FindingDto>.NotFound(localizer["Findings.NotFound"], "Findings.NotFound");
    }

    private ServiceResult<FindingDto> Fail(string key, int statusCode) => ServiceResult<FindingDto>.Fail(localizer[key], key, statusCode);
}
