namespace Aiaetar.Services.Services.ProgramService.Dtos;

// What the public upload page shows. Only what the trainee needs: no ids, no other people's data.
public class PublicReceiptDto
{
    public required string PersonName { get; set; }
    public required string ProgramTitle { get; set; }
    public required string CohortCode { get; set; }
    public decimal AmountDue { get; set; }
    public required string PaymentStatus { get; set; }
    public string? PaymentRejectionReason { get; set; }

    // False once a receipt is in and waiting for review, or the payment is confirmed.
    public bool CanUpload { get; set; }
    public DateTime ExpiresAt { get; set; }
}
