namespace Aiaetar.WebAPI.Helpers;

// Request-size ceilings for upload endpoints: the file limit (FileService) plus room for the other form fields.
// FileService checks the real limit; these only stop an oversized body before it is read.
public static class UploadLimits
{
    public const long ReceiptRequestBytes = 5 * 1024 * 1024 + 64 * 1024;
    public const long DocumentRequestBytes = 10 * 1024 * 1024 + 64 * 1024;
    public const long LogoRequestBytes = 2 * 1024 * 1024 + 64 * 1024;
    public const long ManualRequestBytes = 50 * 1024 * 1024 + 64 * 1024;
    public const long BulkIssueRequestBytes = 2 * 1024 * 1024 + 64 * 1024;
}
