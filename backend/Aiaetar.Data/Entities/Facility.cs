namespace Aiaetar.Data.Entities;

// A facility the institute deals with: a cohort's contracting organisation, or the holder of a facility certificate
// (scope: R1b). Its own people sign in to the facility portal (User.FacilityId).
public class Facility : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public required string Name { get; set; }
    public string? NameAr { get; set; }

    // The commercial register number. Two facilities can be unregistered, so the unique index is filtered.
    [System.ComponentModel.DataAnnotations.MaxLength(50)]
    public string? CommercialRegister { get; set; }

    // The activity the facility is registered for, e.g. "Hotels and resorts".
    public string? Activity { get; set; }
    public string? ActivityAr { get; set; }

    // Departments and sites covered by a qualification scope (badge guide condition 6: a scope never covers an
    // unlisted branch).
    public string? Sites { get; set; }
    public string? SitesAr { get; set; }

    [System.ComponentModel.DataAnnotations.MaxLength(256)]
    public string? Email { get; set; }

    [System.ComponentModel.DataAnnotations.MaxLength(32)]
    public string? Phone { get; set; }

    public string? Address { get; set; }
    public string? AddressAr { get; set; }

    public Guid? HoldingId { get; set; }

    // The facility's current contract with the institute, shown in its portal.
    [System.ComponentModel.DataAnnotations.MaxLength(50)]
    public string? ContractNumber { get; set; }
    public DateOnly? ContractStartsOn { get; set; }
    public DateOnly? ContractEndsOn { get; set; }

    // What each FacilityRole opens in the portal, once the general manager changed it. A role not here has the default.
    public Dictionary<string, List<string>> PortalRoleSections { get; set; } = [];

    // The facility's logo (file storage exists; the upload endpoint lands with the files feature in R1b).
    public Guid? LogoFileId { get; set; }

    // Retiring a facility keeps it for the certificates already issued in its name.
    public bool IsActive { get; set; } = true;

    // Names, register, activity and email, normalized for search. Written on every save.
    public string SearchText { get; set; } = string.Empty;

    public Guid? CreatedById { get; set; }
    public Guid? UpdatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? DeletedAt { get; set; }

    public Holding? Holding { get; set; }
}
