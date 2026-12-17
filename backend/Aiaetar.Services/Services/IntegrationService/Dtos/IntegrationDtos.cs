namespace Aiaetar.Services.Services.IntegrationService.Dtos;

public class CreateApiClientDto
{
    public string? Name { get; set; }
    public string? NameAr { get; set; }
    public string? ContactEmail { get; set; }
    public string? Notes { get; set; }
}

public class UpdateApiClientDto
{
    public string? Name { get; set; }
    public string? NameAr { get; set; }
    public string? ContactEmail { get; set; }
    public string? Notes { get; set; }
    public bool IsActive { get; set; } = true;
}

public class ApiClientDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string? ContactEmail { get; set; }
    public string? Notes { get; set; }
    public bool IsActive { get; set; }
    public int Keys { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CreateApiKeyDto
{
    public string? Label { get; set; }
    public List<string>? Scopes { get; set; }
    public DateTime? ExpiresAt { get; set; }
}

public class ApiKeyDto
{
    public Guid Id { get; set; }
    public string Label { get; set; } = string.Empty;
    public string Prefix { get; set; } = string.Empty;
    public List<string> Scopes { get; set; } = [];
    public DateTime CreatedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public DateTime? RevokedAt { get; set; }
    public DateTime? LastUsedAt { get; set; }
    public bool IsUsable { get; set; }
}

// The one moment the key itself exists outside the database.
public class CreatedApiKeyDto : ApiKeyDto
{
    public string Key { get; set; } = string.Empty;
}
