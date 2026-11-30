namespace Aiaetar.Services.Services.ProgramService.Dtos;

// A transfer receipt: typed by staff for a transfer the trainee sent another way, or by the trainee on the
// public upload page. Sent as multipart form fields, with the receipt image or PDF as the "file" part.
public class SubmitReceiptDto
{
    // InstaPay transaction reference.
    public string PaymentRef { get; set; } = string.Empty;

    // The amount on the transfer.
    public decimal PaidAmount { get; set; }
}
