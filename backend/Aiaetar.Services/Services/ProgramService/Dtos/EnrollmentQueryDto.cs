namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class EnrollmentQueryDto
{
    public Guid? CohortId { get; set; }
    public Guid? PersonId { get; set; }

    // Unpaid, ReceiptSubmitted, Confirmed, Rejected
    public string? PaymentStatus { get; set; }

    // Open, Contract
    public string? CohortType { get; set; }

    // Registered, Completed, Withdrawn
    public string? Status { get; set; }

    // "فيه خصم"
    public bool HasDiscountOnly { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}
