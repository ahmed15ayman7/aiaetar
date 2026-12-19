using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.IntegrationSpecifications;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.IntegrationService.Dtos;

namespace Aiaetar.Services.Services.IntegrationService;

// The parties and their keys. A key is shown once, when it is made, and from then on only its prefix exists anywhere
// outside the caller's own systems.
public class IntegrationService(
    [FromKeyedServices(DataEnvironment.Live)] IUnitOfWork unitOfWork,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer) : IIntegrationService, IApiKeyAuthenticator
{
    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<IReadOnlyList<ApiClientDto>>> GetClientsAsync()
    {
        var clients = await unitOfWork.Repository<ApiClient, Guid>().ListAllWithSpecAsync(new ApiClientWithSpecs());
        var keys = await unitOfWork.Repository<ApiKey, Guid>().ListAllAsync();
        var live = keys.Where(x => x.RevokedAt is null).GroupBy(x => x.ApiClientId).ToDictionary(g => g.Key, g => g.Count());

        return ServiceResult<IReadOnlyList<ApiClientDto>>.Ok(clients.Select(x => ToDto(x, live.GetValueOrDefault(x.Id))).ToList());
    }

    public async Task<ServiceResult<ApiClientDto>> CreateClientAsync(Guid actorId, CreateApiClientDto dto)
    {
        var name = dto.Name?.Trim();
        var nameAr = dto.NameAr?.Trim();
        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(nameAr))
            return ServiceResult<ApiClientDto>.ValidationError(new() { ["name"] = [localizer["Integrations.NameRequired"]] });

        var existing = await unitOfWork.Repository<ApiClient, Guid>().ListAllAsync();
        if (existing.Any(x => string.Equals(x.Name, name, StringComparison.OrdinalIgnoreCase)))
            return ServiceResult<ApiClientDto>.Conflict(localizer["Integrations.ClientExists"], "Integrations.ClientExists");

        var now = Now;
        var client = new ApiClient
        {
            Name = name,
            NameAr = nameAr,
            ContactEmail = string.IsNullOrWhiteSpace(dto.ContactEmail) ? null : dto.ContactEmail.Trim(),
            Notes = string.IsNullOrWhiteSpace(dto.Notes) ? null : dto.Notes.Trim(),
            CreatedAt = now,
            CreatedByUserId = actorId,
            UpdatedAt = now,
        };

        await unitOfWork.Repository<ApiClient, Guid>().AddAsync(client);
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<ApiClientDto>.Created(ToDto(client, 0), localizer["Integrations.ClientCreated"]);
    }

    public async Task<ServiceResult<ApiClientDto>> UpdateClientAsync(Guid actorId, Guid clientId, UpdateApiClientDto dto)
    {
        var repo = unitOfWork.Repository<ApiClient, Guid>();
        var client = await repo.GetByIdWithSpecAsync(new ApiClientWithSpecs(clientId));
        if (client is null) return ServiceResult<ApiClientDto>.NotFound(localizer["Integrations.ClientNotFound"], ErrorCodes.ResourceNotFound);

        var name = dto.Name?.Trim();
        var nameAr = dto.NameAr?.Trim();
        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(nameAr))
            return ServiceResult<ApiClientDto>.ValidationError(new() { ["name"] = [localizer["Integrations.NameRequired"]] });

        client.Name = name;
        client.NameAr = nameAr;
        client.ContactEmail = string.IsNullOrWhiteSpace(dto.ContactEmail) ? null : dto.ContactEmail.Trim();
        client.Notes = string.IsNullOrWhiteSpace(dto.Notes) ? null : dto.Notes.Trim();
        client.IsActive = dto.IsActive;
        client.UpdatedAt = Now;

        repo.Update(client);
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<ApiClientDto>.Ok(ToDto(client, 0), localizer["Integrations.ClientUpdated"]);
    }

    public async Task<ServiceResult<IReadOnlyList<ApiKeyDto>>> GetKeysAsync(Guid clientId)
    {
        var client = await unitOfWork.Repository<ApiClient, Guid>().GetByIdWithSpecAsync(new ApiClientWithSpecs(clientId));
        if (client is null) return ServiceResult<IReadOnlyList<ApiKeyDto>>.NotFound(localizer["Integrations.ClientNotFound"], ErrorCodes.ResourceNotFound);

        var keys = await unitOfWork.Repository<ApiKey, Guid>().ListAllWithSpecAsync(new ApiKeyWithSpecs(clientId));
        var now = Now;
        return ServiceResult<IReadOnlyList<ApiKeyDto>>.Ok(keys.Select(x => ToDto(x, now)).ToList());
    }

    public async Task<ServiceResult<CreatedApiKeyDto>> CreateKeyAsync(Guid actorId, Guid clientId, CreateApiKeyDto dto)
    {
        var client = await unitOfWork.Repository<ApiClient, Guid>().GetByIdWithSpecAsync(new ApiClientWithSpecs(clientId));
        if (client is null) return ServiceResult<CreatedApiKeyDto>.NotFound(localizer["Integrations.ClientNotFound"], ErrorCodes.ResourceNotFound);

        var label = dto.Label?.Trim();
        if (string.IsNullOrWhiteSpace(label))
            return ServiceResult<CreatedApiKeyDto>.ValidationError(new() { ["label"] = [localizer["Integrations.LabelRequired"]] });

        var scopes = (dto.Scopes ?? []).Where(ApiScopes.IsKnown).Distinct().ToList();
        if (scopes.Count == 0)
            return ServiceResult<CreatedApiKeyDto>.ValidationError(new() { ["scopes"] = [localizer["Integrations.ScopeRequired"]] });

        if (dto.ExpiresAt is { } expires && expires <= Now)
            return ServiceResult<CreatedApiKeyDto>.ValidationError(new() { ["expiresAt"] = [localizer["Integrations.ExpiryInPast"]] });

        var (key, prefix, hash) = ApiKeyFormat.Create();
        var now = Now;
        var entity = new ApiKey
        {
            ApiClientId = clientId,
            Label = label,
            Prefix = prefix,
            SecretHash = hash,
            Scopes = scopes,
            ExpiresAt = dto.ExpiresAt,
            CreatedAt = now,
            CreatedByUserId = actorId,
            UpdatedAt = now,
        };

        await unitOfWork.Repository<ApiKey, Guid>().AddAsync(entity);
        await unitOfWork.SaveChangesAsync();

        var created = new CreatedApiKeyDto
        {
            Id = entity.Id,
            Label = entity.Label,
            Prefix = entity.Prefix,
            Scopes = entity.Scopes,
            CreatedAt = entity.CreatedAt,
            ExpiresAt = entity.ExpiresAt,
            IsUsable = true,
            Key = key,
        };
        return ServiceResult<CreatedApiKeyDto>.Created(created, localizer["Integrations.KeyCreated"]);
    }

    public async Task<ServiceResult> RevokeKeyAsync(Guid actorId, Guid clientId, Guid keyId)
    {
        var repo = unitOfWork.Repository<ApiKey, Guid>();
        var keys = await repo.ListAllWithSpecAsync(new ApiKeyWithSpecs(clientId));
        var target = keys.FirstOrDefault(x => x.Id == keyId);
        if (target is null) return ServiceResult.NotFound(localizer["Integrations.KeyNotFound"], ErrorCodes.ResourceNotFound);

        // Revoking twice is not an error: the second answer says the key is already dead, which is what the caller
        // wanted anyway.
        if (target.RevokedAt is null)
        {
            target.RevokedAt = Now;
            target.RevokedByUserId = actorId;
            target.UpdatedAt = target.RevokedAt.Value;
            repo.Update(target);
            await unitOfWork.SaveChangesAsync();
        }

        return ServiceResult.Ok(localizer["Integrations.KeyRevoked"]);
    }

    public async Task<ServiceResult<IReadOnlyList<WebhookEndpointDto>>> GetWebhooksAsync()
    {
        var endpoints = await unitOfWork.Repository<WebhookEndpoint, Guid>().ListAllWithSpecAsync(new WebhookEndpointsWithSpecs());
        return ServiceResult<IReadOnlyList<WebhookEndpointDto>>.Ok(endpoints.Select(ToDto).ToList());
    }

    public async Task<ServiceResult<CreatedWebhookEndpointDto>> CreateWebhookAsync(Guid actorId, CreateWebhookEndpointDto dto)
    {
        var client = await unitOfWork.Repository<ApiClient, Guid>().GetByIdWithSpecAsync(new ApiClientWithSpecs(dto.ApiClientId));
        if (client is null) return ServiceResult<CreatedWebhookEndpointDto>.NotFound(localizer["Integrations.ClientNotFound"], ErrorCodes.ResourceNotFound);

        if (!Uri.TryCreate(dto.Url?.Trim(), UriKind.Absolute, out var url) || url.Scheme is not ("http" or "https"))
            return ServiceResult<CreatedWebhookEndpointDto>.ValidationError(new() { ["url"] = [localizer["Integrations.UrlInvalid"]] });

        var events = (dto.Events ?? []).Where(Webhooks.WebhookEvents.IsKnown).Distinct().ToList();
        if (events.Count == 0)
            return ServiceResult<CreatedWebhookEndpointDto>.ValidationError(new() { ["events"] = [localizer["Integrations.EventsRequired"]] });

        var secret = Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(32));
        var now = Now;
        var endpoint = new WebhookEndpoint
        {
            ApiClientId = dto.ApiClientId,
            Url = url.ToString(),
            Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim(),
            Secret = secret,
            Events = events,
            CreatedAt = now,
            CreatedByUserId = actorId,
            UpdatedAt = now,
        };

        await unitOfWork.Repository<WebhookEndpoint, Guid>().AddAsync(endpoint);
        await unitOfWork.SaveChangesAsync();

        var created = new CreatedWebhookEndpointDto
        {
            Id = endpoint.Id,
            ApiClientId = endpoint.ApiClientId,
            ClientName = client.Name,
            Url = endpoint.Url,
            Description = endpoint.Description,
            Events = endpoint.Events,
            IsActive = endpoint.IsActive,
            CreatedAt = endpoint.CreatedAt,
            Secret = secret,
        };
        return ServiceResult<CreatedWebhookEndpointDto>.Created(created, localizer["Integrations.WebhookCreated"]);
    }

    public async Task<ServiceResult<WebhookEndpointDto>> UpdateWebhookAsync(Guid actorId, Guid endpointId, UpdateWebhookEndpointDto dto)
    {
        var repo = unitOfWork.Repository<WebhookEndpoint, Guid>();
        var endpoint = await repo.GetByIdWithSpecAsync(new WebhookEndpointsWithSpecs(endpointId));
        if (endpoint is null) return ServiceResult<WebhookEndpointDto>.NotFound(localizer["Integrations.WebhookNotFound"], ErrorCodes.ResourceNotFound);

        if (!Uri.TryCreate(dto.Url?.Trim(), UriKind.Absolute, out var url) || url.Scheme is not ("http" or "https"))
            return ServiceResult<WebhookEndpointDto>.ValidationError(new() { ["url"] = [localizer["Integrations.UrlInvalid"]] });

        var events = (dto.Events ?? []).Where(Webhooks.WebhookEvents.IsKnown).Distinct().ToList();
        if (events.Count == 0)
            return ServiceResult<WebhookEndpointDto>.ValidationError(new() { ["events"] = [localizer["Integrations.EventsRequired"]] });

        endpoint.Url = url.ToString();
        endpoint.Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim();
        endpoint.Events = events;
        endpoint.IsActive = dto.IsActive;
        endpoint.UpdatedAt = Now;

        repo.Update(endpoint);
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<WebhookEndpointDto>.Ok(ToDto(endpoint), localizer["Integrations.WebhookUpdated"]);
    }

    public async Task<ServiceResult<IReadOnlyList<WebhookDeliveryDto>>> GetDeliveriesAsync(Guid endpointId, int pageIndex, int pageSize)
    {
        var page = pageIndex < 1 ? 1 : pageIndex;
        var size = pageSize is < 1 or > 100 ? 20 : pageSize;
        var rows = await unitOfWork.Repository<WebhookDelivery, Guid>().ListAllWithSpecAsync(new WebhookDeliveriesWithSpecs(endpointId, page, size));
        return ServiceResult<IReadOnlyList<WebhookDeliveryDto>>.Ok(rows.Select(ToDto).ToList());
    }

    public async Task<ServiceResult<PartnerCertificateDto>> GetCertificateBySerialAsync(string serial)
    {
        var wanted = serial?.Trim().ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(wanted))
            return ServiceResult<PartnerCertificateDto>.NotFound(localizer["Integrations.CertificateNotFound"], ErrorCodes.ResourceNotFound);

        var certificate = await unitOfWork.Repository<Certificate, Guid>()
            .GetByIdWithSpecAsync(new Repository.Specifications.CertificateSpecifications.CertificateWithSpecs(wanted));
        if (certificate is null)
            return ServiceResult<PartnerCertificateDto>.NotFound(localizer["Integrations.CertificateNotFound"], ErrorCodes.ResourceNotFound);

        var now = Now;
        return ServiceResult<PartnerCertificateDto>.Ok(new PartnerCertificateDto
        {
            Serial = certificate.Serial ?? string.Empty,
            Status = certificate.Status.ToString(),
            Type = certificate.Template?.TypeCode ?? string.Empty,
            TemplateCode = certificate.Template?.Code ?? string.Empty,
            IssuedAt = certificate.IssuedAt,
            ExpiresAt = certificate.ExpiresAt,
            Expired = certificate.Status == Data.Enums.CertificateStatus.Issued && certificate.ExpiresAt is { } expires && expires <= now,
        });
    }

    // Called by the authentication handler on every partner request. Nothing is cached: a revocation takes effect on
    // the very next call.
    public async Task<ApiKeyIdentity?> AuthenticateAsync(string? presentedKey)
    {
        var prefix = ApiKeyFormat.PrefixOf(presentedKey);
        if (prefix is null) return null;

        var repo = unitOfWork.Repository<ApiKey, Guid>();
        var key = await repo.GetByIdWithSpecAsync(new ApiKeyWithSpecs(prefix));
        if (key is null || !ApiKeyFormat.Matches(presentedKey!.Trim(), key.SecretHash)) return null;

        var now = Now;
        if (key.RevokedAt is not null || (key.ExpiresAt is not null && key.ExpiresAt <= now) || !key.ApiClient.IsActive)
            return null;

        // When it was last used is worth knowing; a write on every request is not. One a minute is enough for both.
        if (key.LastUsedAt is null || now - key.LastUsedAt.Value > TimeSpan.FromMinutes(1))
        {
            key.LastUsedAt = now;
            key.UpdatedAt = now;
            repo.Update(key);
            await unitOfWork.SaveChangesAsync();
        }

        return new ApiKeyIdentity(key.Id, key.ApiClientId, key.ApiClient.Name, key.ApiClient.NameAr, key.Scopes);
    }

    private static WebhookEndpointDto ToDto(WebhookEndpoint endpoint) => new()
    {
        Id = endpoint.Id,
        ApiClientId = endpoint.ApiClientId,
        ClientName = endpoint.ApiClient?.Name ?? string.Empty,
        Url = endpoint.Url,
        Description = endpoint.Description,
        Events = endpoint.Events,
        IsActive = endpoint.IsActive,
        CreatedAt = endpoint.CreatedAt,
    };

    private static WebhookDeliveryDto ToDto(WebhookDelivery delivery) => new()
    {
        Id = delivery.Id,
        EventType = delivery.EventType,
        Status = delivery.Status.ToString(),
        Attempts = delivery.Attempts,
        CreatedAt = delivery.CreatedAt,
        LastAttemptAt = delivery.LastAttemptAt,
        NextAttemptAt = delivery.NextAttemptAt,
        DeliveredAt = delivery.DeliveredAt,
        ResponseStatus = delivery.ResponseStatus,
        ResponseBody = delivery.ResponseBody,
        Payload = delivery.Payload,
    };

    private static ApiClientDto ToDto(ApiClient client, int keys) => new()
    {
        Id = client.Id,
        Name = client.Name,
        NameAr = client.NameAr,
        ContactEmail = client.ContactEmail,
        Notes = client.Notes,
        IsActive = client.IsActive,
        Keys = keys,
        CreatedAt = client.CreatedAt,
    };

    private static ApiKeyDto ToDto(ApiKey key, DateTime now) => new()
    {
        Id = key.Id,
        Label = key.Label,
        Prefix = key.Prefix,
        Scopes = key.Scopes,
        CreatedAt = key.CreatedAt,
        ExpiresAt = key.ExpiresAt,
        RevokedAt = key.RevokedAt,
        LastUsedAt = key.LastUsedAt,
        IsUsable = key.RevokedAt is null && (key.ExpiresAt is null || key.ExpiresAt > now),
    };
}
