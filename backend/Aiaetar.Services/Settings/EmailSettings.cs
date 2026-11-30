using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Services.Settings;

public class EmailSettings
{
    public const string SectionName = "Email";

    // "Smtp" (the institute's mail server) or "Pickup" (writes .eml files to PickupDirectory: development, demos).
    [Required]
    public string Provider { get; set; } = "Pickup";

    public string? Host { get; set; }
    public int Port { get; set; } = 587;

    // "Auto", "StartTls", "SslOnConnect" or "None".
    public string Security { get; set; } = "Auto";

    // Secrets: Email__Username, Email__Password.
    public string? Username { get; set; }
    public string? Password { get; set; }

    [Required]
    public string FromAddress { get; set; } = "no-reply@aiaetar.com";

    public string FromName { get; set; } = "AIAETAR";

    // Replies go to the institute's contact address, not to no-reply.
    public string? ReplyTo { get; set; }

    // The mail server's daily allowance; the outbox never goes over it in any 24 hours.
    [Range(1, 1_000_000)]
    public int DailyLimit { get; set; } = 450;

    public string PickupDirectory { get; set; } = "storage/mail";

    // Where links in emails point: the admin app (password, "not me", dashboard) and this API (one-click unsubscribe).
    [Required]
    public string AdminBaseUrl { get; set; } = "https://app.aiaetar.com";

    [Required]
    public string ApiBaseUrl { get; set; } = "https://api.aiaetar.com";

    // Footer: "AIAETAR · {address} · {contact email}".
    public string InstituteAddress { get; set; } = "Hurghada, Egypt";
    public string ContactEmail { get; set; } = "info@aiaetar.com";
}
