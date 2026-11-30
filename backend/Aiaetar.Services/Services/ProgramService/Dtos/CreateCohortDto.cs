namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class CreateCohortDto : CohortFieldsDto
{
    public Guid ProgramId { get; set; }
}
