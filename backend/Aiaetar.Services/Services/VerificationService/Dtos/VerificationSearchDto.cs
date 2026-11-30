namespace Aiaetar.Services.Services.VerificationService.Dtos;

// Checking without the QR: a serial or an ID number, always with the holder's first name.
public class VerificationSearchDto
{
    public string? Serial { get; set; }
    public string? IdNumber { get; set; }

    // NationalId (default) or Passport, for IdNumber.
    public string? IdType { get; set; }

    public string FirstName { get; set; } = string.Empty;
}
