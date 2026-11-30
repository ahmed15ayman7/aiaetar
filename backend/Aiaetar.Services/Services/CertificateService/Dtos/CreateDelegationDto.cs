namespace Aiaetar.Services.Services.CertificateService.Dtos;

public class CreateDelegationDto
{
    public Guid DelegateUserId { get; set; }
    public DateTime StartsAt { get; set; }
    public DateTime EndsAt { get; set; }
}
