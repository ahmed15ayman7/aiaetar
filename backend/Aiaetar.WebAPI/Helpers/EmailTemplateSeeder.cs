using Microsoft.EntityFrameworkCore;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Services.Services.NotificationService;

namespace Aiaetar.WebAPI.Helpers;

// Real reference data, so it runs in every environment: adds missing email templates and brings untouched ones up
// to date with EmailTemplateCatalog. A template someone edited from the settings is never overwritten.
public static class EmailTemplateSeeder
{
    public static async Task SeedAsync(AiaetarDbContext context, ILogger logger)
    {
        var existing = await context.EmailTemplates.ToDictionaryAsync(t => t.Key);
        foreach (var definition in EmailTemplateCatalog.All)
        {
            if (!existing.TryGetValue(definition.Key, out var template))
            {
                template = new EmailTemplate
                {
                    Key = definition.Key,
                    SubjectAr = definition.SubjectAr,
                    SubjectEn = definition.SubjectEn,
                    BodyAr = definition.BodyAr,
                    BodyEn = definition.BodyEn,
                };
                context.EmailTemplates.Add(template);
                logger.LogInformation("Adding email template {TemplateKey}", definition.Key);
            }

            if (!template.IsCustomized)
                EmailTemplateService.Apply(template, definition);
        }

        await context.SaveChangesAsync();
    }
}
