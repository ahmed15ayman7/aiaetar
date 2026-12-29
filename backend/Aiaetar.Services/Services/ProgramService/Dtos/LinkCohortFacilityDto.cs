namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class LinkCohortFacilityDto
{
    // The registered facility whose portal shows the cohort; null unlinks it.
    public Guid? FacilityId { get; set; }
}
