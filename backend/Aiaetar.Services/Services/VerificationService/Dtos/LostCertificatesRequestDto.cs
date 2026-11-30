namespace Aiaetar.Services.Services.VerificationService.Dtos;

// "بدل فاقد": the holder types their ID number; if it's registered, a 24-hour link to all their certificates goes
// to the email on file. The answer never says whether the number exists.
public class LostCertificatesRequestDto
{
    public string IdNumber { get; set; } = string.Empty;

    // NationalId (default) or Passport.
    public string? IdType { get; set; }
}
