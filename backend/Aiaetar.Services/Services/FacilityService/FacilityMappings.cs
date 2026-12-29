using Aiaetar.Data.Entities;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.FacilityService.Dtos;

namespace Aiaetar.Services.Services.FacilityService;

public static class FacilityMappings
{
    // Names, register, activity and email, lowercased, so a search term matches any part of them.
    public static string BuildSearchText(string name, string? nameAr, string? register, string? activity, string? activityAr, string? email) =>
        string.Join(' ', new[] { name, nameAr, register, activity, activityAr, email }
            .Where(v => !string.IsNullOrWhiteSpace(v)))
        .ToLowerInvariant();

    public static HoldingDto ToDto(this Holding holding) => new() { Id = holding.Id, Name = LocalizedText.Pick(holding.Name, holding.NameAr), LogoFileId = holding.LogoFileId };

    public static FacilityProfileDto ToProfileDto(this Facility facility) => new()
    {
        Id = facility.Id,
        Name = LocalizedText.Pick(facility.Name, facility.NameAr),
        CommercialRegister = facility.CommercialRegister,
        Activity = LocalizedText.Pick(facility.Activity ?? string.Empty, facility.ActivityAr),
        Email = facility.Email,
        IsActive = facility.IsActive,
    };

    public static FacilityDetailsDto ToDetailsDto(this Facility facility) => new()
    {
        Id = facility.Id,
        DisplayName = LocalizedText.Pick(facility.Name, facility.NameAr),
        Name = facility.Name,
        NameAr = facility.NameAr,
        CommercialRegister = facility.CommercialRegister,
        Activity = facility.Activity,
        ActivityAr = facility.ActivityAr,
        Sites = facility.Sites,
        SitesAr = facility.SitesAr,
        Email = facility.Email,
        Phone = facility.Phone,
        Address = facility.Address,
        AddressAr = facility.AddressAr,
        HoldingId = facility.HoldingId,
        ContractNumber = facility.ContractNumber,
        ContractStartsOn = facility.ContractStartsOn,
        ContractEndsOn = facility.ContractEndsOn,
        LogoFileId = facility.LogoFileId,
        IsActive = facility.IsActive,
        CreatedAt = facility.CreatedAt,
        UpdatedAt = facility.UpdatedAt,
    };
}
