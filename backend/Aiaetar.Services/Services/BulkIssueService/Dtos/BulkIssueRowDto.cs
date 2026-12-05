namespace Aiaetar.Services.Services.BulkIssueService.Dtos;

public class BulkIssueRowDto
{
    // The row number in the uploaded sheet (the header is row 1).
    public int RowNumber { get; set; }
    public string? FullName { get; set; }
    public string? FullNameAr { get; set; }
    public string? IdNumberMasked { get; set; }

    // Ready, Warning, Invalid, Succeeded or Failed.
    public required string Status { get; set; }

    // Why the row is invalid, failed or has a warning, in the uploader's language.
    public List<string> Problems { get; set; } = [];

    public Guid? PersonId { get; set; }
    public Guid? CertificateId { get; set; }
}
