using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Services.FileService;

// The bytes of stored files. Two implementations: S3FileStorage (MinIO) and FileSystemFileStorage.
public interface IFileStorage
{
    Task PutAsync(FileBucket bucket, string key, Stream content, string contentType, CancellationToken cancellationToken = default);
    Task<Stream?> GetAsync(FileBucket bucket, string key, CancellationToken cancellationToken = default);

    // Removes the bytes. No error if they are already gone.
    Task DeleteAsync(FileBucket bucket, string key, CancellationToken cancellationToken = default);
}
