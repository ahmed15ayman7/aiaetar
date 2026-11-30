namespace Aiaetar.Services.Services.FileService.Dtos;

// What a download endpoint streams back. The caller disposes Content.
public sealed record FileDownload(Stream Content, string ContentType, string FileName);
