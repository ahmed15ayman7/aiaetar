using Microsoft.EntityFrameworkCore;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Services.Services.CertificateService;

namespace Aiaetar.WebAPI.Helpers;

// Real reference data, so it runs in every environment (like IdentitySeeder): inserts missing templates and
// refreshes the wording of existing ones from TemplateCatalog. R1a and R1b templates are active; R2 templates
// arrive with the modules that give them a holder.
public static class CertificateTemplateSeeder
{
    public static async Task SeedAsync(AiaetarDbContext context, ILogger logger)
    {
        var existing = await context.CertificateTemplates.ToDictionaryAsync(t => t.TypeCode);
        foreach (var definition in TemplateCatalog.All)
        {
            if (!existing.TryGetValue(definition.TypeCode, out var template))
            {
                template = new CertificateTemplate { TypeCode = definition.TypeCode, Number = definition.Number, Name = definition.Name, Phase = definition.Phase };
                context.CertificateTemplates.Add(template);
                logger.LogInformation("Adding certificate template {Code}", $"{definition.TypeCode}-{definition.Number}");
            }

            template.Number = definition.Number;
            template.Name = definition.Name;
            template.NameAr = definition.NameAr;
            template.HolderKind = definition.HolderKind;
            template.RequiresEnrollment = definition.RequiresEnrollment;
            template.ValidityMonths = definition.ValidityMonths;
            template.Phase = definition.Phase;
            template.IsActive = definition.Phase is "R1a" or "R1b";
            template.Fields = [.. definition.Fields];
            template.Intro = definition.Intro;
            template.Lead = definition.Lead;
            template.Subject = definition.Subject;
            template.Tail = definition.Tail;
        }

        await context.SaveChangesAsync();
    }
}
