namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class CreateEnrollmentDto
{
    public Guid PersonId { get; set; }
    public decimal DiscountAmount { get; set; }
    public string? DiscountReason { get; set; }
}
