using Aiaetar.Data.Entities;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Services.Services.FileService;

namespace Aiaetar.Services.Services.ManualService;

// A replaced manual goes entirely: its row, its pages (by the foreign key), its file row and, once that is saved, the PDF.
internal static class ManualRemoval
{
    public static async Task<List<StoredFile>> StageManualRemovalAsync(this IUnitOfWork unitOfWork, IEnumerable<FacilityManual> manuals)
    {
        var files = new List<StoredFile>();
        foreach (var manual in manuals)
        {
            unitOfWork.Repository<FacilityManual, Guid>().Delete(manual);
            if (await unitOfWork.Repository<StoredFile, Guid>().GetByIdAsync(manual.FileId) is not { } file)
                continue;
            unitOfWork.Repository<StoredFile, Guid>().Delete(file);
            files.Add(file);
        }

        return files;
    }

    public static async Task RemoveAsync(this IFileStorage storage, IEnumerable<StoredFile> files)
    {
        foreach (var file in files)
            await storage.DeleteAsync(file.Bucket, file.Key);
    }
}
