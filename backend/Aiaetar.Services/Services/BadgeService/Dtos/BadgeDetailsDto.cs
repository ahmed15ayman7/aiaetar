namespace Aiaetar.Services.Services.BadgeService.Dtos;

public class BadgeDetailsDto
{
    public Guid Id { get; set; }
    public Guid FacilityId { get; set; }
    public string FacilityName { get; set; } = string.Empty;
    public string FacilityNameAr { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public string TypeName { get; set; } = string.Empty;
    public string? Scope { get; set; }
    public string? ScopeAr { get; set; }
    public string? Number { get; set; }
    public string? VerifyCode { get; set; }
    public string? VerifyUrl { get; set; }
    public string Status { get; set; } = string.Empty;
    public int CurrentVersion { get; set; }
    public DateTime? IssuedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public string? SuspensionReason { get; set; }
    public DateTime? WithdrawalRemovalDueAt { get; set; }
    public DateTime? RemovalConfirmedAt { get; set; }
    public required IReadOnlyList<BadgeConditionDto> Conditions { get; set; }
}
