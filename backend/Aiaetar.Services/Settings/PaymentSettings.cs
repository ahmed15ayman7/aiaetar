namespace Aiaetar.Services.Settings;

public class PaymentSettings
{
    public const string SectionName = "Payments";

    // Printed in the registration email. Waiting for the institute's details.
    public string? InstaPayNumber { get; set; }
    public string? InstaPayAccountName { get; set; }
}
