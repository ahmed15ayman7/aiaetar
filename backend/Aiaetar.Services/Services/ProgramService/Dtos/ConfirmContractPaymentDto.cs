namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class ConfirmContractPaymentDto
{
    public string PaymentRef { get; set; } = string.Empty;
    public string TwoFactorCode { get; set; } = string.Empty;
}
