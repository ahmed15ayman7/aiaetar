namespace Aiaetar.Services.Services.BadgeService.Dtos;

public class SuspendBadgeDto
{
    public required string Reason { get; set; }
    public required string TwoFactorCode { get; set; }
}
