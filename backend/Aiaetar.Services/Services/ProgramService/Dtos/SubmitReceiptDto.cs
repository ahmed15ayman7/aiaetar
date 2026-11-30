namespace Aiaetar.Services.Services.ProgramService.Dtos;

// Staff recording a transfer the trainee sent another way (the public upload page arrives with Files).
public class SubmitReceiptDto
{
    // InstaPay transaction reference.
    public string PaymentRef { get; set; } = string.Empty;

    // The amount on the transfer.
    public decimal PaidAmount { get; set; }
}
