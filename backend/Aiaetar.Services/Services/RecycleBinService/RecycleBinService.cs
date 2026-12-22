using System.Linq.Expressions;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.RecycleBinSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.RecycleBinService.Dtos;
using Aiaetar.Services.Services.StepUpService;

namespace Aiaetar.Services.Services.RecycleBinService;

public class RecycleBinService(
    IUnitOfWork unitOfWork,
    IStepUpService stepUp,
    IStringLocalizer<SharedResource> localizer,
    ILogger<RecycleBinService> logger) : IRecycleBinService
{
    // Every register whose delete goes to the bin (RecordDeletion), with the title its row shows.
    private static readonly IBin[] Bins =
    [
        new Bin<Person>("person", x => LocalizedText.Pick(x.FullName, x.FullNameAr)),
        new Bin<Facility>("facility", x => LocalizedText.Pick(x.Name, x.NameAr)),
        new Bin<Badge>("badge", x => x.Number ?? LocalizedText.Pick(x.Facility?.Name ?? x.Scope ?? "—", x.Facility?.NameAr ?? x.ScopeAr), x => x.Facility!),
        new Bin<FacilityAssessment>("assessment", x => $"{x.Number} · {LocalizedText.Pick(x.Facility?.Name ?? "—", x.Facility?.NameAr)}", x => x.Facility!),
        new Bin<Document>("document", x => LocalizedText.Pick(x.Title, x.TitleAr)),
        new Bin<TrainingProgram>("program", x => $"{x.Code} · {LocalizedText.Pick(x.Title, x.TitleAr)}"),
        new Bin<Cohort>("cohort", x => x.Code),
        new Bin<LibraryItem>("library", x => LocalizedText.Pick(x.Title, x.TitleAr)),
        new Bin<Expense>("expense", x => $"{x.Reference} · {x.Description}"),
        new Bin<Certificate>("certificate",
            x => x.Serial ?? LocalizedText.Pick(x.Person?.FullName ?? x.Facility?.Name ?? "—", x.Person?.FullNameAr ?? x.Facility?.NameAr),
            x => x.Person!, x => x.Facility!),
        new Bin<MagazineCategory>("magazine-category", x => LocalizedText.Pick(x.Name, x.NameAr)),
        new Bin<MagazineIssue>("magazine-issue", x => LocalizedText.Pick(x.Title, x.TitleAr)),
        new Bin<MagazineArticle>("magazine-article", x => LocalizedText.Pick(x.Title, x.TitleAr)),
    ];

    // shortcut: the whole bin in one list, no paging; page it if the bin ever holds thousands of rows.
    public async Task<ServiceResult<List<RecycleBinItemDto>>> GetAllAsync()
    {
        var items = new List<RecycleBinItemDto>();
        foreach (var bin in Bins)
            items.AddRange(await bin.ListAsync(unitOfWork));
        return ServiceResult<List<RecycleBinItemDto>>.Ok(items.OrderByDescending(x => x.DeletedAt).ToList());
    }

    public async Task<ServiceResult> RestoreAsync(string kind, Guid id)
    {
        logger.LogInformation("Restoring {Kind} {Id} from the recycle bin", kind, id);
        var record = await FindAsync(kind, id);
        if (record is null)
            return NotFound(kind, id);

        record.DeletedAt = null;
        try
        {
            await unitOfWork.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // A live record took its code (or ID number, or slug) while it sat in the bin.
            unitOfWork.ClearTracking();
            logger.LogWarning("Restoring {Kind} {Id} clashes with a live record", kind, id);
            return ServiceResult.Conflict(localizer["RecycleBin.RestoreConflict"], "RecycleBin.RestoreConflict");
        }

        return ServiceResult.Ok(localizer["RecycleBin.Restored"]);
    }

    public async Task<ServiceResult> PurgeAsync(Guid callerId, string kind, Guid id, PurgeRecycleBinItemDto dto)
    {
        logger.LogInformation("Deleting {Kind} {Id} for good", kind, id);
        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified;

        var bin = Bins.FirstOrDefault(b => b.Kind == kind);
        var record = bin is null ? null : await bin.FindAsync(unitOfWork, id);
        if (bin is null || record is null)
            return NotFound(kind, id);

        bin.Delete(unitOfWork, record);
        try
        {
            await unitOfWork.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            unitOfWork.ClearTracking();
            return RecordDeletion.InUse(localizer);
        }

        return ServiceResult.Ok(localizer["RecycleBin.Purged"]);
    }

    private async Task<ISoftDeletable?> FindAsync(string kind, Guid id) =>
        Bins.FirstOrDefault(b => b.Kind == kind) is { } bin ? await bin.FindAsync(unitOfWork, id) : null;

    private ServiceResult NotFound(string kind, Guid id)
    {
        logger.LogWarning("{Kind} {Id} is not in the recycle bin", kind, id);
        return ServiceResult.NotFound(localizer["RecycleBin.NotFound"], "RecycleBin.NotFound");
    }

    private interface IBin
    {
        string Kind { get; }
        Task<List<RecycleBinItemDto>> ListAsync(IUnitOfWork unitOfWork);
        Task<ISoftDeletable?> FindAsync(IUnitOfWork unitOfWork, Guid id);
        void Delete(IUnitOfWork unitOfWork, ISoftDeletable record);
    }

    private sealed class Bin<TEntity>(string kind, Func<TEntity, string> title, params Expression<Func<TEntity, object>>[] includes)
        : IBin where TEntity : class, ISoftDeletable
    {
        public string Kind => kind;

        public async Task<List<RecycleBinItemDto>> ListAsync(IUnitOfWork unitOfWork) =>
            (await unitOfWork.Repository<TEntity, Guid>().ListAllWithSpecAsync(new DeletedWithSpecs<TEntity>(includes)))
            .Select(x => new RecycleBinItemDto { Kind = kind, Id = x.Id, Title = title(x), DeletedAt = x.DeletedAt!.Value })
            .ToList();

        public async Task<ISoftDeletable?> FindAsync(IUnitOfWork unitOfWork, Guid id) =>
            await unitOfWork.Repository<TEntity, Guid>().GetByIdWithSpecAsync(new DeletedWithSpecs<TEntity>(id));

        public void Delete(IUnitOfWork unitOfWork, ISoftDeletable record) =>
            unitOfWork.Repository<TEntity, Guid>().Delete((TEntity)record);
    }
}
