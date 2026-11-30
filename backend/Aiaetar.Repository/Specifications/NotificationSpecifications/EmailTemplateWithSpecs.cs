using Aiaetar.Data.Entities;

namespace Aiaetar.Repository.Specifications.NotificationSpecifications;

// Templates are institute settings (settings.manage): no owner parameter.
public class EmailTemplateWithSpecs : BaseSpecification<EmailTemplate>
{
    public EmailTemplateWithSpecs(string key)
        : base(x => x.Key == key)
    {
    }

    public EmailTemplateWithSpecs()
    {
        ApplyOrderBy(x => x.Key);
    }
}
