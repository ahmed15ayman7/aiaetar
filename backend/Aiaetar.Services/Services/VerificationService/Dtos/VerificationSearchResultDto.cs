namespace Aiaetar.Services.Services.VerificationService.Dtos;

// By serial: at most one result. By ID number: the person's currently valid certificates. Empty means nothing
// matched (the page says "not in AIAETAR's records", never why).
public class VerificationSearchResultDto
{
    public required IReadOnlyList<VerificationResultDto> Results { get; set; }
}
