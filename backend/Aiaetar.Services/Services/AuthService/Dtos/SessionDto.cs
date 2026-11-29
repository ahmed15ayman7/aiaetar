namespace Aiaetar.Services.Services.AuthService.Dtos;

public class SessionDto
{
    public Guid Id { get; set; }
    public bool IsCurrent { get; set; }
    public bool RememberMe { get; set; }
    public bool MultiFactor { get; set; }
    public string? IpAddress { get; set; }
    public string? UserAgent { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime LastUsedAt { get; set; }
    public DateTime ExpiresAt { get; set; }
}
