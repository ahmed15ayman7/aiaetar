namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class BulkConfirmPaymentsDto
{
    public List<Guid> EnrollmentIds { get; set; } = [];
    public string TwoFactorCode { get; set; } = string.Empty;
}
