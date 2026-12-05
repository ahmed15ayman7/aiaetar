namespace Aiaetar.Services.Services.BadgeService.Dtos;

public class WithdrawBadgeDto
{
    public required string Reason { get; set; }
    public required string TwoFactorCode { get; set; }
}
