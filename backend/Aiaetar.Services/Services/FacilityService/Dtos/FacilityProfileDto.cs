namespace Aiaetar.Services.Services.FacilityService.Dtos;

// A list row: never the details shape.
public class FacilityProfileDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? CommercialRegister { get; set; }
    public string? Activity { get; set; }
    public string? Email { get; set; }
    public bool IsActive { get; set; }
}
