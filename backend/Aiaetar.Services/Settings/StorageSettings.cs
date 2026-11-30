using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Services.Settings;

public class StorageSettings
{
    public const string SectionName = "Storage";

    // "S3" (MinIO in production, or any S3-compatible service) or "FileSystem" (development and tests).
    [Required]
    public string Provider { get; set; } = "FileSystem";

    // S3: e.g. "http://minio:9000". Keys are secrets: Storage__AccessKey / Storage__SecretKey.
    public string? ServiceUrl { get; set; }
    public string? AccessKey { get; set; }
    public string? SecretKey { get; set; }
    public string Region { get; set; } = "us-east-1";

    // Bucket names are this prefix + the bucket, e.g. "aiaetar-certificates".
    public string BucketPrefix { get; set; } = "aiaetar-";

    // FileSystem: where the buckets are folders.
    public string RootPath { get; set; } = "storage";
}
