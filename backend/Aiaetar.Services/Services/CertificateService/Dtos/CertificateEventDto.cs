namespace Aiaetar.Services.Services.CertificateService.Dtos;

public class CertificateEventDto
{
    public required string Type { get; set; }
    public int? VersionNumber { get; set; }
    public Guid ActorId { get; set; }
    public string? Reason { get; set; }
    public string? Note { get; set; }
    public DateTime At { get; set; }
}
