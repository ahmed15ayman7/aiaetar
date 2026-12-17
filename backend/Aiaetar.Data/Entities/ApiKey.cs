using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Data.Entities;

// A key one party authenticates with. The key itself is never stored: the prefix finds the row in one indexed read and
// the hash of the whole key is what a presented key is compared against, so a copy of the database hands nobody a
// working key.
public class ApiKey
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public Guid ApiClientId { get; set; }
    public ApiClient ApiClient { get; set; } = null!;

    [MaxLength(120)]
    public required string Label { get; set; }

    // The opening characters of the key, in clear: what the admin screen shows so a key can be recognised, and what a
    // presented key is looked up by.
    [MaxLength(24)]
    public required string Prefix { get; set; }

    // Base64 SHA-256 of the whole key. A fast hash on purpose: the secret carries 256 bits of randomness, so there is
    // nothing to brute-force, and every partner request pays for this comparison.
    [MaxLength(64)]
    public required string SecretHash { get; set; }

    // What the key may do, as scope codes: verification.read, certificates.read, programs.read.
    public List<string> Scopes { get; set; } = [];

    public DateTime? ExpiresAt { get; set; }
    public DateTime? RevokedAt { get; set; }
    public Guid? RevokedByUserId { get; set; }

    // Written when the key is used, not counted: a number of calls is a counter nothing reads.
    public DateTime? LastUsedAt { get; set; }

    public DateTime CreatedAt { get; set; }
    public Guid? CreatedByUserId { get; set; }
    public DateTime UpdatedAt { get; set; }
}
