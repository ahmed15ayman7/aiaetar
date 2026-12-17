using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;

using Aiaetar.Repository.Interfaces;
using Aiaetar.Services.Resources;

namespace Aiaetar.Services.Helper;

// One way to delete a record. A record that has gone out (issued, published, paid) is refused: it is revoked,
// withdrawn or retired instead. A record other rows still point at is refused by the database's Restrict keys,
// and that refusal is a 409 asking to retire it, never a 500.
public static class RecordDeletion
{
    public static async Task<ServiceResult> DeleteAsync<TEntity>(
        this IUnitOfWork unitOfWork,
        TEntity? entity,
        string notFoundKey,
        IStringLocalizer<SharedResource> localizer,
        bool deletable = true) where TEntity : class
    {
        if (entity is null)
            return ServiceResult.NotFound(localizer[notFoundKey], notFoundKey);
        if (!deletable)
            return ServiceResult.Conflict(localizer["Records.NotDeletable"], "Records.NotDeletable");

        unitOfWork.Repository<TEntity, Guid>().Delete(entity);
        try
        {
            await unitOfWork.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            unitOfWork.ClearTracking();
            return InUse(localizer);
        }

        return ServiceResult.Ok(localizer["Records.Deleted"]);
    }

    public static ServiceResult InUse(IStringLocalizer<SharedResource> localizer) =>
        ServiceResult.Conflict(localizer["Records.InUse"], "Records.InUse");
}
