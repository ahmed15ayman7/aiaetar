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

// What a partner learns about a certificate by its serial: the document's state, never the holder's identity. The
// holder's name is the public verification page's business, not a list a key can page through.
public class PartnerCertificateDto
{
    public string Serial { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public string TemplateCode { get; set; } = string.Empty;
    public DateTime? IssuedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public bool Expired { get; set; }
}

public class CreateWebhookEndpointDto
{
    public Guid ApiClientId { get; set; }
    public string? Url { get; set; }
    public string? Description { get; set; }
    public List<string>? Events { get; set; }
}

public class UpdateWebhookEndpointDto
{
    public string? Url { get; set; }
    public string? Description { get; set; }
    public List<string>? Events { get; set; }
    public bool IsActive { get; set; } = true;
}

public class WebhookEndpointDto
{
    public Guid Id { get; set; }
    public Guid ApiClientId { get; set; }
    public string ClientName { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public string? Description { get; set; }
    public List<string> Events { get; set; } = [];
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
}

// The secret is shown once, when the endpoint is created: it is what the receiver verifies the signature with.
public class CreatedWebhookEndpointDto : WebhookEndpointDto
{
    public string Secret { get; set; } = string.Empty;
}

public class WebhookDeliveryDto
{
    public Guid Id { get; set; }
    public string EventType { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public int Attempts { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? LastAttemptAt { get; set; }
    public DateTime NextAttemptAt { get; set; }
    public DateTime? DeliveredAt { get; set; }
    public int? ResponseStatus { get; set; }
    public string? ResponseBody { get; set; }
    public string Payload { get; set; } = string.Empty;
}
