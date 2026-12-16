namespace Aiaetar.Services.Services.BadgeService.Dtos;

// What the public badge page shows. Never the internal reason for a suspension or a withdrawal, and never a
// forbidden phrase ("ISO Certified" and the like).
public class PublicBadgeDto
{
    public string Status { get; set; } = string.Empty;
    public string? FacilityName { get; set; }
    public string? Field { get; set; }
    public string? Scope { get; set; }
    public string? Number { get; set; }
    public DateTime? IssuedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public string Disclaimer { get; set; } = string.Empty;
}
