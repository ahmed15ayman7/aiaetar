namespace Aiaetar.Services.Services.ProgramService.Dtos;

public abstract class CohortFieldsDto
{
    // Open, Contract
    public string Type { get; set; } = "Open";

    // Planned, Open, InProgress, Completed, Cancelled
    public string Status { get; set; } = "Planned";
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string? Location { get; set; }
    public string? LocationAr { get; set; }
    public int? Capacity { get; set; }

    // Overrides the program's price for an open cohort; null uses the program's.
    public decimal? Fee { get; set; }

    // Contract cohorts only.
    public string? FacilityName { get; set; }
    public string? FacilityNameAr { get; set; }
    // The registered facility the contract is for: it sees the course and the payment in its portal.
    public Guid? FacilityId { get; set; }
    public decimal? ContractAmount { get; set; }

    // People holding the Trainer role.
    public List<Guid> TrainerIds { get; set; } = [];
}
