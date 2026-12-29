using System.Security.Cryptography;

using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.PermissionService;

namespace Aiaetar.Services.Services.FileService;

public class FileService(
    IFileStorage storage,
    IUnitOfWork unitOfWork,
    IPermissionService permissionService,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<FileService> logger) : IFileService
{
    // Scope: receipts up to 5 MB. Supporting documents may be scanned letters: 10 MB.
    // A whole operating manual, often scanned: 50 MB. A logo is inlined in every report it prints on: 2 MB.
    public static long MaxBytes(FileBucket bucket) => bucket switch
    {
        FileBucket.Receipts => 5 * 1024 * 1024,
        FileBucket.Manuals => 50 * 1024 * 1024,
        FileBucket.Logos => 2 * 1024 * 1024,
        _ => 10 * 1024 * 1024,
    };

    // Who may open a file, by bucket.
    private static readonly Dictionary<FileBucket, string[]> ReadPermissions = new()
    {
        [FileBucket.Certificates] = [Permissions.CertificatesView],
        [FileBucket.Documents] = [Permissions.CertificatesView],
        [FileBucket.Receipts] = [Permissions.PaymentsConfirm, Permissions.ProgramsManage],
        [FileBucket.Reports] = [Permissions.QualityView],
        [FileBucket.Imports] = [Permissions.CertificatesDraft],
        [FileBucket.Library] = [Permissions.QualityView],
        [FileBucket.Magazine] = [Permissions.MagazineEdit],
        [FileBucket.Programs] = [Permissions.PeopleView],
        [FileBucket.Trainers] = [Permissions.ContentManage],
        [FileBucket.Team] = [Permissions.ContentManage],
        [FileBucket.Manuals] = [Permissions.FacilitiesView],
        [FileBucket.Logos] = [Permissions.FacilitiesView],
    };

    public async Task<ServiceResult<StoredFile>> StageUploadAsync(FileBucket bucket, Stream content, string? originalName, Guid? uploadedById)
    {
        // Read at most one byte past the limit: an oversized upload is refused without buffering all of it.
        var limit = MaxBytes(bucket);
        using var buffer = new MemoryStream();
        await CopyUpToAsync(content, buffer, limit + 1);
        if (buffer.Length > limit)
            return ServiceResult<StoredFile>.Fail(localizer["Files.TooLarge", limit / (1024 * 1024)], "Files.TooLarge", 413);
        if (buffer.Length == 0)
            return ServiceResult<StoredFile>.Fail(localizer["Files.Empty"], "Files.Empty");

        var bytes = buffer.ToArray();
        var detected = FileTypeDetector.Detect(bytes);
        if (bucket == FileBucket.Manuals && detected?.ContentType != "application/pdf")
        {
            logger.LogWarning("Upload refused: a manual must be a PDF");
            return ServiceResult<StoredFile>.Fail(localizer["Files.PdfOnly"], "Files.PdfOnly", 415);
        }

        if (bucket == FileBucket.Logos && detected?.ContentType == "application/pdf")
        {
            logger.LogWarning("Upload refused: a logo must be an image");
            return ServiceResult<StoredFile>.Fail(localizer["Files.ImageOnly"], "Files.ImageOnly", 415);
        }

        if (detected is not { } type)
        {
            logger.LogWarning("Upload refused: not a JPEG, PNG or PDF");
            return ServiceResult<StoredFile>.Fail(localizer["Files.TypeNotAllowed"], "Files.TypeNotAllowed", 415);
        }

        var now = timeProvider.GetUtcNow().UtcDateTime;
        var key = $"{now:yyyy}/{now:MM}/{Guid.CreateVersion7():N}{type.Extension}";
        var file = await StoreAsync(bucket, key, bytes, type.ContentType, SafeName(originalName), uploadedById, now);
        return ServiceResult<StoredFile>.Ok(file);
    }

    public Task<ServiceResult<StoredFileDto>> UploadDocumentAsync(Stream content, string? originalName, Guid uploadedById) =>
        UploadAsync(FileBucket.Documents, content, originalName, uploadedById);

    public async Task<ServiceResult<StoredFileDto>> UploadAsync(FileBucket bucket, Stream content, string? originalName, Guid uploadedById)
    {
        logger.LogInformation("User {UserId} uploading a file to {Bucket}", uploadedById, bucket);
        var staged = await StageUploadAsync(bucket, content, originalName, uploadedById);
        if (!staged.Success)
            return staged.AsFailure<StoredFileDto>();

        await unitOfWork.SaveChangesAsync();
        return ServiceResult<StoredFileDto>.Created(ToDto(staged.Data!), localizer["Files.Uploaded"]);
    }

    public async Task<int> CleanupOrphanSubmissionUploadsAsync(int batchSize, CancellationToken cancellationToken = default)
    {
        var cutoff = timeProvider.GetUtcNow().UtcDateTime.AddHours(-24);
        var orphans = await unitOfWork.ListOrphanSubmissionUploadsAsync(cutoff, batchSize, cancellationToken);
        var removed = 0;
        foreach (var file in orphans)
        {
            // The row first: if it is still in use the delete is refused and the bytes stay. A failed byte delete
            // later leaves only unreferenced bytes.
            if (!await unitOfWork.TryDeleteFileRowAsync(file.Id, cancellationToken))
                continue;
            await storage.DeleteAsync(file.Bucket, file.Key, cancellationToken);
            removed++;
        }

        if (removed > 0)
            logger.LogInformation("Removed {Count} orphaned submission uploads", removed);
        return removed;
    }

    public Task<StoredFile> StageGeneratedAsync(FileBucket bucket, string key, byte[] content, string contentType, string fileName) =>
        StoreAsync(bucket, key, content, contentType, fileName, uploadedById: null, timeProvider.GetUtcNow().UtcDateTime);

    public async Task<ServiceResult<FileDownload>> OpenAsync(Guid callerId, Guid fileId)
    {
        var file = await unitOfWork.Repository<StoredFile, Guid>().GetByIdAsync(fileId);
        if (file is null)
            return ServiceResult<FileDownload>.NotFound(localizer["Files.NotFound"], "Files.NotFound");

        var permissions = await permissionService.GetEffectivePermissionsAsync(callerId);
        if (!ReadPermissions[file.Bucket].Any(permissions.Contains))
        {
            logger.LogWarning("User {CallerId} may not open file {FileId} in {Bucket}", callerId, fileId, file.Bucket);
            return ServiceResult<FileDownload>.Forbidden(localizer[ErrorCodes.Forbidden], ErrorCodes.Forbidden);
        }

        var download = await OpenTrustedAsync(file);
        return download is null
            ? ServiceResult<FileDownload>.NotFound(localizer["Files.NotFound"], "Files.NotFound")
            : ServiceResult<FileDownload>.Ok(download);
    }

    public async Task<FileDownload?> OpenTrustedAsync(Guid fileId) =>
        await unitOfWork.Repository<StoredFile, Guid>().GetByIdAsync(fileId) is { } file ? await OpenTrustedAsync(file) : null;

    public StoredFileDto ToDto(StoredFile file) => new()
    {
        Id = file.Id,
        ContentType = file.ContentType,
        Size = file.Size,
        Sha256 = file.Sha256,
        OriginalName = file.OriginalName,
        CreatedAt = file.CreatedAt,
    };

    private async Task<FileDownload?> OpenTrustedAsync(StoredFile file)
    {
        var stream = await storage.GetAsync(file.Bucket, file.Key);
        if (stream is null)
        {
            // The row exists but the bytes don't: storage was lost or restored without them. Worth an alert.
            logger.LogError("File {FileId} is recorded but missing from storage ({Bucket}/{Key})", file.Id, file.Bucket, file.Key);
            return null;
        }

        return new FileDownload(stream, file.ContentType, file.OriginalName ?? Path.GetFileName(file.Key));
    }

    private async Task<StoredFile> StoreAsync(FileBucket bucket, string key, byte[] bytes, string contentType, string? name, Guid? uploadedById, DateTime now)
    {
        using (var stream = new MemoryStream(bytes, writable: false))
            await storage.PutAsync(bucket, key, stream, contentType);

        var file = new StoredFile
        {
            Bucket = bucket,
            Key = key,
            ContentType = contentType,
            Size = bytes.LongLength,
            Sha256 = Convert.ToHexStringLower(SHA256.HashData(bytes)),
            OriginalName = name,
            UploadedById = uploadedById,
            CreatedAt = now,
            UpdatedAt = now,
        };
        await unitOfWork.Repository<StoredFile, Guid>().AddAsync(file);
        logger.LogInformation("Stored {Size} bytes as {Bucket}/{Key}", file.Size, bucket, key);
        return file;
    }

    private static async Task CopyUpToAsync(Stream source, Stream destination, long max)
    {
        var buffer = new byte[81920];
        long total = 0;
        int read;
        while (total < max && (read = await source.ReadAsync(buffer.AsMemory(0, (int)Math.Min(buffer.Length, max - total)))) > 0)
        {
            await destination.WriteAsync(buffer.AsMemory(0, read));
            total += read;
        }
    }

    // Keep the uploaded name only for display; strip paths and control characters.
    private static string? SafeName(string? name)
    {
        if (string.IsNullOrWhiteSpace(name))
            return null;
        var cleaned = new string(Path.GetFileName(name).Where(c => !char.IsControl(c)).ToArray()).Trim();
        return cleaned.Length == 0 ? null : cleaned[..Math.Min(cleaned.Length, 200)];
    }
}
