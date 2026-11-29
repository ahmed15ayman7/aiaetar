namespace Aiaetar.Data.Entities;

// Stored as a SHA-256 hash of a 64-byte random value. High entropy, so looking it up by its hash is safe
// (unlike a 6-digit code — see patterns/P4). A consumed token presented again means it was stolen:
// the whole session is revoked.
public class RefreshToken
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid SessionId { get; set; }
    public required string TokenHash { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ConsumedAt { get; set; }

    public UserSession? Session { get; set; }
}
