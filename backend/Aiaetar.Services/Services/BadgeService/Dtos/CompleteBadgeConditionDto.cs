namespace Aiaetar.Services.Services.BadgeService.Dtos;

public class CompleteBadgeConditionDto
{
    // The uploaded evidence for this condition (upload it with POST /badges/files first).
    public Guid FileId { get; set; }
}
