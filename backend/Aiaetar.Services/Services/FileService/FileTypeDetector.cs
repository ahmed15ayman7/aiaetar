namespace Aiaetar.Services.Services.FileService;

// Scope: "the file's real type is checked". The type comes from the file's first bytes, never from its name or the
// browser's Content-Type, so a script renamed .jpg is refused.
public static class FileTypeDetector
{
    public static (string ContentType, string Extension)? Detect(ReadOnlySpan<byte> head) => head switch
    {
        [0xFF, 0xD8, 0xFF, ..] => ("image/jpeg", ".jpg"),
        [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, ..] => ("image/png", ".png"),
        [0x25, 0x50, 0x44, 0x46, 0x2D, ..] => ("application/pdf", ".pdf"), // %PDF-
        _ => null,
    };
}
