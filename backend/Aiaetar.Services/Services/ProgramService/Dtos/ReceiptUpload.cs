namespace Aiaetar.Services.Services.ProgramService.Dtos;

// The receipt file sent with a submission (multipart). The controller owns the stream.
public sealed record ReceiptUpload(Stream Content, string? FileName);
