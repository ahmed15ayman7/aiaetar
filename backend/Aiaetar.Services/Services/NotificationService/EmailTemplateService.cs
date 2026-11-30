using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Entities;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.NotificationSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.NotificationService.Dtos;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.NotificationService;

public class EmailTemplateService(
    IUnitOfWork unitOfWork,
    IOptions<EmailSettings> emailOptions,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<EmailTemplateService> logger) : IEmailTemplateService
{
    public async Task<ServiceResult<IReadOnlyList<EmailTemplateProfileDto>>> GetAllAsync()
    {
        var stored = (await unitOfWork.Repository<EmailTemplate, Guid>().ListAllWithSpecAsync(new EmailTemplateWithSpecs())).ToDictionary(t => t.Key);
        return ServiceResult<IReadOnlyList<EmailTemplateProfileDto>>.Ok(EmailTemplateCatalog.All.Select(d => new EmailTemplateProfileDto
        {
            Key = d.Key,
            Name = LocalizedText.Pick(d.Name, d.NameAr),
            IsCustomized = stored.TryGetValue(d.Key, out var t) && t.IsCustomized,
            UpdatedAt = stored.TryGetValue(d.Key, out var u) ? u.UpdatedAt : default,
        }).ToList());
    }

    public async Task<ServiceResult<EmailTemplateDetailsDto>> GetAsync(string key)
    {
        if (!EmailTemplateCatalog.TryGet(key, out var definition))
            return NotFound(key);
        return ServiceResult<EmailTemplateDetailsDto>.Ok(ToDetails(definition, await LoadAsync(key)));
    }

    public async Task<ServiceResult<EmailTemplateDetailsDto>> UpdateAsync(Guid callerId, string key, UpdateEmailTemplateDto dto)
    {
        logger.LogInformation("User {CallerId} editing email template {TemplateKey}", callerId, key);
        if (!EmailTemplateCatalog.TryGet(key, out var definition))
            return NotFound(key);

        if (UnknownVariables(definition, dto) is { Count: > 0 } unknown)
        {
            logger.LogWarning("Template {TemplateKey} edit refused: unknown variables {Variables}", key, string.Join(",", unknown));
            return ServiceResult<EmailTemplateDetailsDto>.ValidationError(
                new() { ["body"] = unknown.Select(v => localizer["Notifications.UnknownVariable", v].Value).ToArray() },
                localizer["Notifications.UnknownVariables"], "Notifications.UnknownVariables");
        }

        if (definition.ButtonUrl is not null && (string.IsNullOrWhiteSpace(dto.ButtonAr) || string.IsNullOrWhiteSpace(dto.ButtonEn)))
            return ServiceResult<EmailTemplateDetailsDto>.ValidationError(
                new() { ["buttonAr"] = [localizer["Validation.Required"]] }, localizer["Notifications.ButtonRequired"], "Notifications.ButtonRequired");

        var template = await LoadOrCreateAsync(definition);
        template.SubjectAr = dto.SubjectAr.Trim();
        template.SubjectEn = dto.SubjectEn.Trim();
        template.BodyAr = dto.BodyAr.Trim();
        template.BodyEn = dto.BodyEn.Trim();
        template.ButtonAr = definition.ButtonUrl is null ? null : dto.ButtonAr!.Trim();
        template.ButtonEn = definition.ButtonUrl is null ? null : dto.ButtonEn!.Trim();
        template.IsCustomized = true;
        template.UpdatedById = callerId;
        template.UpdatedAt = timeProvider.GetUtcNow().UtcDateTime;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<EmailTemplateDetailsDto>.Ok(ToDetails(definition, template), localizer["Notifications.TemplateSaved"]);
    }

    public async Task<ServiceResult<EmailTemplateDetailsDto>> ResetAsync(Guid callerId, string key)
    {
        logger.LogInformation("User {CallerId} resetting email template {TemplateKey}", callerId, key);
        if (!EmailTemplateCatalog.TryGet(key, out var definition))
            return NotFound(key);

        var template = await LoadOrCreateAsync(definition);
        Apply(template, definition);
        template.IsCustomized = false;
        template.UpdatedById = callerId;
        template.UpdatedAt = timeProvider.GetUtcNow().UtcDateTime;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<EmailTemplateDetailsDto>.Ok(ToDetails(definition, template), localizer["Notifications.TemplateReset"]);
    }

    public async Task<ServiceResult<EmailPreviewDto>> PreviewAsync(string key, UpdateEmailTemplateDto? draft)
    {
        if (!EmailTemplateCatalog.TryGet(key, out var definition))
            return ServiceResult<EmailPreviewDto>.NotFound(localizer["Notifications.TemplateNotFound"], "Notifications.TemplateNotFound");

        if (draft is not null && UnknownVariables(definition, draft) is { Count: > 0 } unknown)
            return ServiceResult<EmailPreviewDto>.ValidationError(
                new() { ["body"] = unknown.Select(v => localizer["Notifications.UnknownVariable", v].Value).ToArray() },
                localizer["Notifications.UnknownVariables"], "Notifications.UnknownVariables");

        var stored = await LoadAsync(key);
        var content = draft is not null
            ? new EmailContent(draft.SubjectAr, draft.SubjectEn, draft.BodyAr, draft.BodyEn, draft.ButtonAr, draft.ButtonEn)
            : stored is not null
                ? new EmailContent(stored.SubjectAr, stored.SubjectEn, stored.BodyAr, stored.BodyEn, stored.ButtonAr, stored.ButtonEn)
                : new EmailContent(definition.SubjectAr, definition.SubjectEn, definition.BodyAr, definition.BodyEn, definition.ButtonAr, definition.ButtonEn);

        var values = new EmailValues();
        foreach (var name in definition.Variables)
            values.Set(name, EmailTemplateCatalog.Variables[name].SampleAr, EmailTemplateCatalog.Variables[name].SampleEn);
        var settings = emailOptions.Value;
        var rendered = EmailRenderer.Render(content, values, englishFirst: false,
            definition.ButtonUrl is null ? null : values.Get(definition.ButtonUrl),
            new EmailFooter(settings.InstituteAddress, settings.ContactEmail, definition.OptOutApplies ? "https://aiaetar.com/unsubscribe/…" : null));
        return ServiceResult<EmailPreviewDto>.Ok(new EmailPreviewDto { Subject = rendered.Subject, Html = rendered.Html, Text = rendered.Text });
    }

    // Copies the catalogue's wording onto a row.
    public static void Apply(EmailTemplate template, EmailTemplateDefinition definition)
    {
        template.SubjectAr = definition.SubjectAr;
        template.SubjectEn = definition.SubjectEn;
        template.BodyAr = definition.BodyAr;
        template.BodyEn = definition.BodyEn;
        template.ButtonAr = definition.ButtonAr;
        template.ButtonEn = definition.ButtonEn;
    }

    private static List<string> UnknownVariables(EmailTemplateDefinition definition, UpdateEmailTemplateDto dto) =>
        new[] { dto.SubjectAr, dto.SubjectEn, dto.BodyAr, dto.BodyEn, dto.ButtonAr, dto.ButtonEn }
            .SelectMany(EmailRenderer.VariablesIn)
            .Where(v => !definition.Variables.Contains(v))
            .Distinct()
            .ToList();

    private Task<EmailTemplate?> LoadAsync(string key) =>
        unitOfWork.Repository<EmailTemplate, Guid>().GetByIdWithSpecAsync(new EmailTemplateWithSpecs(key));

    private async Task<EmailTemplate> LoadOrCreateAsync(EmailTemplateDefinition definition)
    {
        if (await LoadAsync(definition.Key) is { } existing)
            return existing;

        var created = new EmailTemplate
        {
            Key = definition.Key,
            SubjectAr = definition.SubjectAr,
            SubjectEn = definition.SubjectEn,
            BodyAr = definition.BodyAr,
            BodyEn = definition.BodyEn,
        };
        await unitOfWork.Repository<EmailTemplate, Guid>().AddAsync(created);
        return created;
    }

    private static EmailTemplateDetailsDto ToDetails(EmailTemplateDefinition d, EmailTemplate? t) => new()
    {
        Key = d.Key,
        Name = LocalizedText.Pick(d.Name, d.NameAr),
        SubjectAr = t?.SubjectAr ?? d.SubjectAr,
        SubjectEn = t?.SubjectEn ?? d.SubjectEn,
        BodyAr = t?.BodyAr ?? d.BodyAr,
        BodyEn = t?.BodyEn ?? d.BodyEn,
        ButtonAr = t is null ? d.ButtonAr : t.ButtonAr,
        ButtonEn = t is null ? d.ButtonEn : t.ButtonEn,
        HasButton = d.ButtonUrl is not null,
        OptOutApplies = d.OptOutApplies,
        IsCustomized = t?.IsCustomized ?? false,
        UpdatedAt = t?.UpdatedAt ?? default,
        Variables = d.Variables.Select(v => new EmailTemplateVariableDto
        {
            Name = v,
            Label = LocalizedText.Pick(EmailTemplateCatalog.Variables[v].Label, EmailTemplateCatalog.Variables[v].LabelAr),
        }).ToList(),
    };

    private ServiceResult<EmailTemplateDetailsDto> NotFound(string key)
    {
        logger.LogWarning("Email template {TemplateKey} not found", key);
        return ServiceResult<EmailTemplateDetailsDto>.NotFound(localizer["Notifications.TemplateNotFound"], "Notifications.TemplateNotFound");
    }
}
