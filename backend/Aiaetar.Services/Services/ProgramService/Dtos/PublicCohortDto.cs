namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class PublicCohortDto
{
    public required string Code { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string? Location { get; set; }
    public decimal Fee { get; set; }
    public int? SeatsLeft { get; set; }
}
