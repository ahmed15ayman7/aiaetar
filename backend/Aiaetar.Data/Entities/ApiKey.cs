using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Data.Entities;

// A party's credential. Only a hash is stored, so the key itself exists once, at creation, and can never be shown or
// recovered again. Revoking sets RevokedAt; the key is checked against it on every request, so revoke is immediate.
public class ApiKey
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public Guid PartyId { get; set; }

    // The first characters of the key, kept in clear so a person can tell two keys apart in the list.
    [MaxLength(16)]
    public required string Prefix { get; set; }

    // SHA-256 of the whole key, hex. Unique, so a key can be found in one index lookup.
    [MaxLength(64)]
    public required string KeyHash { get; set; }

    [MaxLength(100)]
    public required string Label { get; set; }

    // What this key may do, as permission codes. An endpoint checks its own scope on every call.
    public List<string> Scopes { get; set; } = [];

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public Guid CreatedById { get; set; }

    // Written at most once an hour per key, never on every request.
    public DateTime? LastUsedAt { get; set; }

    public DateTime? RevokedAt { get; set; }
    public Guid? RevokedById { get; set; }

    [MaxLength(200)]
    public string? RevokeReason { get; set; }

    public ApiParty? Party { get; set; }

    public bool IsActive => RevokedAt is null;
}
