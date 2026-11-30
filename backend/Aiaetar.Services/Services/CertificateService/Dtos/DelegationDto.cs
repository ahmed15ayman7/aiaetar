namespace Aiaetar.Services.Services.CertificateService.Dtos;

public class DelegationDto
{
    public Guid Id { get; set; }
    public Guid DelegateId { get; set; }
    public required string DelegateName { get; set; }
    public required string DelegatorName { get; set; }
    public DateTime StartsAt { get; set; }
    public DateTime EndsAt { get; set; }
    public bool IsActive { get; set; }
}
