using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Services.FileService;

// The bytes of stored files. Two implementations: S3FileStorage (MinIO) and FileSystemFileStorage.
public interface IFileStorage
{
    Task PutAsync(FileBucket bucket, string key, Stream content, string contentType, CancellationToken cancellationToken = default);
    Task<Stream?> GetAsync(FileBucket bucket, string key, CancellationToken cancellationToken = default);
}
