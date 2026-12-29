using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.AssessmentSpecifications;
using Aiaetar.Repository.Specifications.PortalSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AssessmentService;
using Aiaetar.Services.Services.AssessmentService.Dtos;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Services.PortalService.Dtos;

namespace Aiaetar.Services.Services.PortalService;

// A facility's side of its findings: who fixes each one, and the evidence that it was fixed. The institute still
// verifies and closes (FindingService).
public interface IPortalFindingService
{
    Task<ServiceResult<IReadOnlyList<PortalFindingDto>>> ListAsync(PortalMember member);
    Task<ServiceResult<PortalFindingDto>> AssignAsync(PortalMember member, Guid id, AssignFindingDto dto);
    Task<ServiceResult<PortalFindingDto>> ResolveAsync(PortalMember member, Guid id, PortalResolveFindingDto dto, Stream file, string fileName);
    Task<ServiceResult<FileDownload>> OpenFileAsync(PortalMember member, Guid id);
}

public class PortalFindingService(
    IUnitOfWork unitOfWork,
    IFindingService findings,
    IFileService files,
    IInAppNotificationService inApp,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<PortalFindingService> logger) : IPortalFindingService
{
    // shortcut: the newest 500 findings are read whole and filtered on screen; page the list if a facility ever passes that.
    internal const int Rows = 500;

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<IReadOnlyList<PortalFindingDto>>> ListAsync(PortalMember member)
    {
        var rows = await unitOfWork.Repository<QualityFinding, Guid>()
            .ListAllWithSpecAsync(QualityFindingWithSpecs.ForFacility(member.FacilityId, member.OnlyDepartment, Rows));
        return ServiceResult<IReadOnlyList<PortalFindingDto>>.Ok(rows.Select(ToDto).ToList());
    }

    public async Task<ServiceResult<PortalFindingDto>> AssignAsync(PortalMember member, Guid id, AssignFindingDto dto)
    {
        logger.LogInformation("User {UserId} assigning finding {FindingId} to department {DepartmentId}", member.UserId, id, dto.DepartmentId);
        if (await LoadAsync(member, id) is not { } finding)
            return Fail("Findings.NotFound", 404);
        if (finding.Status == FindingStatus.Closed)
            return Fail("Findings.NotOpen", 409);

        FacilityDepartment? department = null;
        if (dto.DepartmentId is { } departmentId)
        {
            department = await unitOfWork.Repository<FacilityDepartment, Guid>()
                .GetByIdWithSpecAsync(new FacilityDepartmentWithSpecs(member.FacilityId, departmentId));
            if (department is null)
                return Fail("FacilityDepartments.NotFound", 400);
        }

        var now = Now;
        finding.DepartmentId = department?.Id;
        finding.Department = department;
        finding.DepartmentNote = department is null || string.IsNullOrWhiteSpace(dto.Note) ? null : dto.Note.Trim();
        finding.RowVersion = Guid.NewGuid().ToByteArray();
        finding.UpdatedAt = now;
        await unitOfWork.Repository<FacilityActivity, Guid>().AddAsync(member.Did(
            department is null ? "finding.unassigned" : "finding.assigned", $"{finding.Number} · {department?.Name}".TrimEnd(' ', '·'), now));
        try
        {
            await unitOfWork.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            return Fail("Common.ChangedConcurrently", 409);
        }
        return ServiceResult<PortalFindingDto>.Ok(ToDto(finding), localizer["Findings.Saved"]);
    }

    public async Task<ServiceResult<PortalFindingDto>> ResolveAsync(PortalMember member, Guid id, PortalResolveFindingDto dto, Stream file, string fileName)
    {
        logger.LogInformation("User {UserId} sending evidence for finding {FindingId}", member.UserId, id);
        if (await LoadAsync(member, id) is not { } finding)
            return Fail("Findings.NotFound", 404);
        if (finding.Status != FindingStatus.Open)
            return Fail("Findings.NotOpen", 409);

        var stored = await files.UploadAsync(FileBucket.Reports, file, fileName, member.UserId);
        if (!stored.Success)
            return stored.AsFailure<PortalFindingDto>();

        // Both rows are saved by FindingService's own save, with the finding or not at all.
        var now = Now;
        await unitOfWork.Repository<FacilityActivity, Guid>().AddAsync(member.Did("finding.resolved", finding.Number, now));
        await inApp.QueueAsync(InAppNotificationEvents.FindingEvidenceSubmitted(finding, (await FacilityAsync(member))!, now));
        var saved = await findings.ResolveAsync(member.UserId, id, new ResolveFindingDto { Resolution = dto.Resolution, FileId = stored.Data!.Id });
        if (!saved.Success)
            return saved.AsFailure<PortalFindingDto>();
        await inApp.PublishAsync();
        return ServiceResult<PortalFindingDto>.Ok(ToDto((await LoadAsync(member, id))!), saved.Message!);
    }

    public async Task<ServiceResult<FileDownload>> OpenFileAsync(PortalMember member, Guid id) =>
        await LoadAsync(member, id) is { ResolutionFileId: { } fileId } && await files.OpenTrustedAsync(fileId) is { } download
            ? ServiceResult<FileDownload>.Ok(download)
            : ServiceResult<FileDownload>.NotFound(localizer["Files.NotFound"], "Files.NotFound");

    private Task<QualityFinding?> LoadAsync(PortalMember member, Guid id) => unitOfWork.Repository<QualityFinding, Guid>()
        .GetByIdWithSpecAsync(QualityFindingWithSpecs.ForFacility(member.FacilityId, member.OnlyDepartment, id));

    private Task<Facility?> FacilityAsync(PortalMember member) => unitOfWork.Repository<Facility, Guid>().GetByIdAsync(member.FacilityId);

    private PortalFindingDto ToDto(QualityFinding finding)
    {
        var item = finding.ItemPosition is { } position ? AssessmentCatalog.Items[position - 1] : null;
        return new PortalFindingDto
        {
            Id = finding.Id,
            Number = finding.Number,
            Class = finding.Class.ToString(),
            Status = finding.Status.ToString(),
            Requirement = finding.Requirement,
            Evidence = finding.Evidence,
            ItemText = item is null ? null : LocalizedText.Pick(item.Text, item.TextAr),
            AssessmentNumber = finding.Assessment?.Number,
            DueOn = finding.DueOn,
            Overdue = finding.Status != FindingStatus.Closed && finding.DueOn < DateOnly.FromDateTime(CairoTime.FromUtc(Now)),
            DepartmentId = finding.DepartmentId,
            Department = finding.Department is { } department ? LocalizedText.Pick(department.Name, department.NameAr) : null,
            DepartmentNote = finding.DepartmentNote,
            Resolution = finding.Resolution,
            HasFile = finding.ResolutionFileId is not null,
            ResolvedAt = finding.ResolvedAt,
            VerificationNote = finding.VerificationNote,
            ClosedAt = finding.ClosedAt,
            CreatedAt = finding.CreatedAt,
        };
    }

    private ServiceResult<PortalFindingDto> Fail(string key, int statusCode)
    {
        logger.LogWarning("Portal finding change refused: {Code}", key);
        return ServiceResult<PortalFindingDto>.Fail(localizer[key], key, statusCode);
    }
}
