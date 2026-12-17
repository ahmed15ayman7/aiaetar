using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.IntegrationService.Dtos;

namespace Aiaetar.Services.Services.IntegrationService;

// The parties that call the system, and the keys they hold.
public interface IIntegrationService
{
    Task<ServiceResult<IReadOnlyList<ApiClientDto>>> GetClientsAsync();
    Task<ServiceResult<ApiClientDto>> CreateClientAsync(Guid actorId, CreateApiClientDto dto);
    Task<ServiceResult<ApiClientDto>> UpdateClientAsync(Guid actorId, Guid clientId, UpdateApiClientDto dto);

    Task<ServiceResult<IReadOnlyList<ApiKeyDto>>> GetKeysAsync(Guid clientId);

    // The only call that ever returns the key itself. Everything afterwards shows the prefix.
    Task<ServiceResult<CreatedApiKeyDto>> CreateKeyAsync(Guid actorId, Guid clientId, CreateApiKeyDto dto);

    Task<ServiceResult> RevokeKeyAsync(Guid actorId, Guid clientId, Guid keyId);

    Task<ServiceResult<IReadOnlyList<WebhookEndpointDto>>> GetWebhooksAsync();
    Task<ServiceResult<CreatedWebhookEndpointDto>> CreateWebhookAsync(Guid actorId, CreateWebhookEndpointDto dto);
    Task<ServiceResult<WebhookEndpointDto>> UpdateWebhookAsync(Guid actorId, Guid endpointId, UpdateWebhookEndpointDto dto);
    Task<ServiceResult<IReadOnlyList<WebhookDeliveryDto>>> GetDeliveriesAsync(Guid endpointId, int pageIndex, int pageSize);

    // The partner read: a certificate's state by its serial, with no personal data in it.
    Task<ServiceResult<PartnerCertificateDto>> GetCertificateBySerialAsync(string serial);
}

// What a presented key proved, for the authentication handler to build a principal from.
public sealed record ApiKeyIdentity(Guid KeyId, Guid ApiClientId, string ClientName, string ClientNameAr, IReadOnlyList<string> Scopes);

public interface IApiKeyAuthenticator
{
    Task<ApiKeyIdentity?> AuthenticateAsync(string? presentedKey);
}
