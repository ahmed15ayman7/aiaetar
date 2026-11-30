namespace Aiaetar.Services.Services.FileService.Dtos;

public class StoredFileDto
{
    public Guid Id { get; set; }
    public required string ContentType { get; set; }
    public long Size { get; set; }
    public required string Sha256 { get; set; }
    public string? OriginalName { get; set; }
    public DateTime CreatedAt { get; set; }
}
