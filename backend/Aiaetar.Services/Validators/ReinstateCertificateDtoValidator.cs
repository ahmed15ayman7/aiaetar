using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.CertificateService.Dtos;

namespace Aiaetar.Services.Validators;

public class ReinstateCertificateDtoValidator : AbstractValidator<ReinstateCertificateDto>
{
    public ReinstateCertificateDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Note).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(1000).WithMessage(localizer["Validation.MaxLength", 1000]);
        RuleFor(x => x.TwoFactorCode).Must(TwoFactorCodeRules.IsSixDigits).WithMessage(localizer["Validation.TwoFactorCodeFormat"]);
    }
}
