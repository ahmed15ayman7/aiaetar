namespace Aiaetar.Services.Services.CertificateService.Dtos;

// The home dashboard's numbers. Months are Cairo months, January first.
public class CertificateStatsDto
{
    // Stored states only: Draft, Issued, Suspended, Revoked ("Expired" is an Issued one past its date).
    public Dictionary<string, int> ByStatus { get; set; } = [];
    public int[] IssuedThisYear { get; set; } = new int[12];
    public int[] IssuedLastYear { get; set; } = new int[12];
    public int IssuedToday { get; set; }
    public int VerificationsThisMonth { get; set; }
}
