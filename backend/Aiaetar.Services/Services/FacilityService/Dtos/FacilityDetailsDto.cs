namespace Aiaetar.Services.Services.FacilityService.Dtos;

public class FacilityDetailsDto
{
    public Guid Id { get; set; }

    // One resolved field by culture, plus both for the edit form.
    public string DisplayName { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? NameAr { get; set; }

    public string? CommercialRegister { get; set; }
    public string? Activity { get; set; }
    public string? ActivityAr { get; set; }
    public string? Sites { get; set; }
    public string? SitesAr { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string? AddressAr { get; set; }
    public Guid? HoldingId { get; set; }
    public string? ContractNumber { get; set; }
    public DateOnly? ContractStartsOn { get; set; }
    public DateOnly? ContractEndsOn { get; set; }
    public Guid? LogoFileId { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
