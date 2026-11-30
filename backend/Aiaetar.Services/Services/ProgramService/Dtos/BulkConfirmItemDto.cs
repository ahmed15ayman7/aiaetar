namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class BulkConfirmItemDto
{
    public Guid EnrollmentId { get; set; }

    // Confirmed (or WillConfirm in a preview), Skipped
    public required string Outcome { get; set; }
    public string? ReasonCode { get; set; }
    public decimal? PaidAmount { get; set; }
    public decimal AmountDue { get; set; }
    public bool AmountDiffers { get; set; }
}
