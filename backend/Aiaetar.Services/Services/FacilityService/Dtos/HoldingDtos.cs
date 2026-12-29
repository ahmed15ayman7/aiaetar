namespace Aiaetar.Services.Services.FacilityService.Dtos;

// The company that owns several facilities.
public class HoldingDto
{
    public Guid Id { get; set; }
    public required string Name { get; set; }
    public Guid? LogoFileId { get; set; }
}

public class CreateHoldingDto
{
    public string Name { get; set; } = string.Empty;
    public string? NameAr { get; set; }
}
