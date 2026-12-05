namespace Aiaetar.Services.Services.FacilityService.Dtos;

public class UpdateFacilityDto : CreateFacilityDto
{
    public bool IsActive { get; set; } = true;
}
