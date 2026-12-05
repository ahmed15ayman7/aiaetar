using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.CertificateService.Dtos;

namespace Aiaetar.Services.Validators;

public class ExportCertificatesDtoValidator : AbstractValidator<ExportCertificatesDto>
{
    public ExportCertificatesDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        Include(new CertificateQueryDtoValidator(localizer));
        RuleFor(x => x.TwoFactorCode).NotEmpty().WithMessage(localizer["Validation.Required"]);
    }
}
