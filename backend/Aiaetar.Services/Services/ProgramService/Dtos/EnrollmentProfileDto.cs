namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class EnrollmentProfileDto
{
    public Guid Id { get; set; }
    public Guid PersonId { get; set; }
    public required string PersonName { get; set; }
    public Guid CohortId { get; set; }
    public required string CohortCode { get; set; }
    public required string ProgramTitle { get; set; }
    public required string CohortType { get; set; }
    public required string Status { get; set; }
    public required string PaymentStatus { get; set; }
    public decimal AmountDue { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal? PaidAmount { get; set; }
    public bool AmountDiffers { get; set; }
    public string? PaymentRef { get; set; }
    public DateTime? ReceiptSubmittedAt { get; set; }
    public Guid? ReceiptFileId { get; set; }
    public DateTime CreatedAt { get; set; }
}
