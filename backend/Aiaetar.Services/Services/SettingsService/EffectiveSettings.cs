namespace Aiaetar.Services.Services.SettingsService;

// The values the runtime uses: the stored row when there is one, the environment defaults otherwise. Everything that
// prints the institute's name, builds a verification link, sets a session's length or names a contact address reads
// this, so an empty table behaves exactly as the deployment did before the table existed.
public sealed record EffectiveSettings(
    string InstituteNameAr,
    string InstituteNameEn,
    string ContactEmail,
    string VerificationBaseUrl,
    int SessionMinutes)
{
    // {base}/{code}: the same shape the printed QR codes already use.
    public string VerifyUrl(string code) => $"{VerificationBaseUrl.TrimEnd('/')}/{code}";
}
