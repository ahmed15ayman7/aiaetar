using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.CertificateService.Dtos;

namespace Aiaetar.Services.Validators;

public class ApproveCertificateDtoValidator : AbstractValidator<ApproveCertificateDto>
{
    public ApproveCertificateDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.TwoFactorCode).Must(TwoFactorCodeRules.IsSixDigits).WithMessage(localizer["Validation.TwoFactorCodeFormat"]);
    }
}
