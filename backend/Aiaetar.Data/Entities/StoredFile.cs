using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// A file in object storage (MinIO / S3). The bytes live there; this row records what and whose they are.
public class StoredFile
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public FileBucket Bucket { get; set; }

    [MaxLength(200)]
    public required string Key { get; set; }

    // Detected from the file's own bytes, not trusted from the upload.
    [MaxLength(100)]
    public required string ContentType { get; set; }

    public long Size { get; set; }

    [MaxLength(64)]
    public required string Sha256 { get; set; }

    [MaxLength(200)]
    public string? OriginalName { get; set; }

    // Null for files the system makes (certificate PDFs) or a trainee uploads through a link.
    public Guid? UploadedById { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
