using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;

using Aiaetar.Data.Entities;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Services.Resources;

namespace Aiaetar.Services.Helper;

// One way to delete a record. A record that has gone out (issued, published, paid) is refused: it is revoked,
// withdrawn or retired instead. A record other rows still point at is refused by the database's Restrict keys,
// and that refusal is a 409 asking to retire it, never a 500. A record that could go is moved to the recycle bin
// (DeletedAt set) instead, so the CEO can restore it or delete it for good.
public static class RecordDeletion
{
    public static async Task<ServiceResult> DeleteAsync<TEntity>(
        this IUnitOfWork unitOfWork,
        TEntity? entity,
        string notFoundKey,
        IStringLocalizer<SharedResource> localizer,
        bool deletable = true) where TEntity : class, ISoftDeletable
    {
        if (entity is null)
            return ServiceResult.NotFound(localizer[notFoundKey], notFoundKey);
        if (!deletable)
            return ServiceResult.Conflict(localizer["Records.NotDeletable"], "Records.NotDeletable");

        // Try the real delete and roll it back: only a record nothing points at goes to the bin, so no live row is
        // ever left pointing at a hidden one.
        var repository = unitOfWork.Repository<TEntity, Guid>();
        await unitOfWork.BeginTransactionAsync();
        try
        {
            repository.Delete(entity);
            await unitOfWork.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            await unitOfWork.RollbackAsync();
            unitOfWork.ClearTracking();
            return InUse(localizer);
        }
        catch
        {
            await unitOfWork.RollbackAsync();
            throw;
        }

        await unitOfWork.RollbackAsync();
        unitOfWork.ClearTracking();
        var binned = await repository.GetByIdAsync(entity.Id)
            ?? throw new InvalidOperationException($"{typeof(TEntity).Name} {entity.Id} vanished during its delete check.");
        binned.DeletedAt = DateTime.UtcNow;
        await unitOfWork.SaveChangesAsync();

        return ServiceResult.Ok(localizer["Records.Deleted"]);
    }

    public static ServiceResult InUse(IStringLocalizer<SharedResource> localizer) =>
        ServiceResult.Conflict(localizer["Records.InUse"], "Records.InUse");
}
