namespace Aiaetar.Services.Services.FacilityService.Dtos;

public class CreateFacilityDto
{
    public required string Name { get; set; }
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

    // The contract with the institute, and the company that owns the facility.
    public Guid? HoldingId { get; set; }
    public string? ContractNumber { get; set; }
    public DateOnly? ContractStartsOn { get; set; }
    public DateOnly? ContractEndsOn { get; set; }
}
