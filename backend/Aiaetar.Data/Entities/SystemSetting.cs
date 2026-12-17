using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Data.Entities;

// The institute's own settings: the fields the admin settings screen edits. One row, read through
// ISystemSettingsService, which falls back to the environment (Urls, Sessions, Email) when the row is missing, so an
// empty table changes nothing.
public class SystemSetting
{
    // The singleton's fixed id: a second row cannot be created by accident.
    public static readonly Guid SingletonId = Guid.Parse("00000000-0000-0000-0000-000000000001");

    public Guid Id { get; set; } = SingletonId;

    [MaxLength(200)]
    public required string InstituteNameAr { get; set; }

    [MaxLength(200)]
    public required string InstituteNameEn { get; set; }

    [MaxLength(256)]
    public required string ContactEmail { get; set; }

    // The public site's verification base, without a locale and without the code: links are {base}/{code}. It must
    // match what the printed QR codes already point at, so it defaults to {Urls:Site}/verify.
    [MaxLength(512)]
    public required string VerificationBaseUrl { get; set; }

    // How long a normal sign-in lasts. Remember-me keeps its own value in Sessions:RememberMeHours.
    public int SessionMinutes { get; set; }

    // Room for the next setting without a migration: a JSON object of key → value.
    public Dictionary<string, string> Extra { get; set; } = new();

    public Guid? UpdatedById { get; set; }
    public DateTime UpdatedAt { get; set; }
}
