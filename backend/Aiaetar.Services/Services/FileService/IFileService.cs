using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.FileService.Dtos;

namespace Aiaetar.Services.Services.FileService;

public interface IFileService
{
    // Checks the real type (JPEG, PNG or PDF) and size, stores the bytes, and records the file. Not saved to the
    // database until the caller's SaveChanges, so the file row commits with the record that uses it.
    Task<ServiceResult<StoredFile>> StageUploadAsync(FileBucket bucket, Stream content, string? originalName, Guid? uploadedById);

    // A standalone upload (a correction's supporting document), saved at once; the caller then refers to its id.
    Task<ServiceResult<StoredFileDto>> UploadDocumentAsync(Stream content, string? originalName, Guid uploadedById);

    // The same standalone upload into another bucket (a magazine cover).
    Task<ServiceResult<StoredFileDto>> UploadAsync(FileBucket bucket, Stream content, string? originalName, Guid uploadedById);

    // Stores bytes the system made itself (certificate PDFs). Same staging rule.
    Task<StoredFile> StageGeneratedAsync(FileBucket bucket, string key, byte[] content, string contentType, string fileName);

    // The file, if the caller's permissions allow its bucket.
    Task<ServiceResult<FileDownload>> OpenAsync(Guid callerId, Guid fileId);

    Task<FileDownload?> OpenTrustedAsync(Guid fileId);

    StoredFileDto ToDto(StoredFile file);

    // Deletes uploads from the public magazine form that no submission ever used, once they are a day old.
    Task<int> CleanupOrphanSubmissionUploadsAsync(int batchSize, CancellationToken cancellationToken = default);
}
