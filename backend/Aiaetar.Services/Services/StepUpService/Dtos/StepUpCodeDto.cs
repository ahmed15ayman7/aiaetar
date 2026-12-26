namespace Aiaetar.Services.Services.StepUpService.Dtos;

public class StepUpCodeDto
{
    // Sent as twoFactorCode with the action being confirmed.
    public string Code { get; set; } = string.Empty;
}
