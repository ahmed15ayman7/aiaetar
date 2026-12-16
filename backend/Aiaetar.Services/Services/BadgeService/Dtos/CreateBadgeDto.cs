namespace Aiaetar.Services.Services.BadgeService.Dtos;

public class CreateBadgeDto
{
    public Guid FacilityId { get; set; }

    // Ims, Iso9001, Iso14001, Iso45001, Iso22000 or QualificationCompleted.
    public required string Type { get; set; }

    public string? Scope { get; set; }
    public string? ScopeAr { get; set; }
}
