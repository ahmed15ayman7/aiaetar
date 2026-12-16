namespace Aiaetar.Services.Services.BadgeService.Dtos;

public class BadgeProfileDto
{
    public Guid Id { get; set; }
    public Guid FacilityId { get; set; }
    public string FacilityName { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public string? Number { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime? ExpiresAt { get; set; }
    public int CompletedConditions { get; set; }
}
