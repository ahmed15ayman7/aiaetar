using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// One signed-in device. Its refresh tokens rotate on every use; ExpiresAt is absolute and never extended by rotation.
public class UserSession
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid UserId { get; set; }
    public AuthenticationLevel AuthenticationLevel { get; set; }
    public bool RememberMe { get; set; }
    public string? IpAddress { get; set; }
    public string? UserAgent { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public DateTime LastUsedAt { get; set; } = DateTime.UtcNow;
    public DateTime ExpiresAt { get; set; }
    public DateTime? RevokedAt { get; set; }

    public User? User { get; set; }
    public ICollection<RefreshToken> RefreshTokens { get; set; } = [];
}
