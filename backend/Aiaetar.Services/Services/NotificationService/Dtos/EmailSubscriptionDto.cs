namespace Aiaetar.Services.Services.NotificationService.Dtos;

// The public unsubscribe page. Only a masked address, so a forwarded link reveals little.
public class EmailSubscriptionDto
{
    public required string EmailMasked { get; set; }
    public bool Unsubscribed { get; set; }
}
