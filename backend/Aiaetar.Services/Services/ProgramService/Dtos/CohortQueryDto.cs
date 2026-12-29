namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class CohortQueryDto
{
    public Guid? ProgramId { get; set; }
    public string? Type { get; set; }
    public string? Status { get; set; }
    public Guid? TrainerId { get; set; }
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }

    // Contract cohorts whose facility uploaded a transfer receipt nobody has answered yet.
    public bool ReceiptWaiting { get; set; }

    // Contract cohorts linked to a registered facility (true) or carrying a typed name only (false).
    public bool? Linked { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}
