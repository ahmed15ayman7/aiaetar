using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.CertificateService.Dtos;

namespace Aiaetar.Services.Validators;

public class ReturnCertificateDtoValidator : AbstractValidator<ReturnCertificateDto>
{
    public ReturnCertificateDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Reason).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(1000).WithMessage(localizer["Validation.MaxLength", 1000]);
    }
}
