namespace Aiaetar.Services.Services.ProgramService.Dtos;

// The private link sent to a trainee (by WhatsApp or email) to upload their InstaPay receipt.
public class ReceiptLinkDto
{
    public required string Url { get; set; }
    public DateTime ExpiresAt { get; set; }
}
