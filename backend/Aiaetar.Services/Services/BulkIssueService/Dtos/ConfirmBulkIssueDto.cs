namespace Aiaetar.Services.Services.BulkIssueService.Dtos;

public class ConfirmBulkIssueDto
{
    // CERT-F02 for the whole upload: the preparer confirms attendance and assessment of every row being issued.
    public bool EligibilityConfirmed { get; set; }
}
