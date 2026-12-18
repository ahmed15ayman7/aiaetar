using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.VerificationService.Dtos;

namespace Aiaetar.Services.Validators;

public class VerifiedCertificatesQueryDtoValidator : AbstractValidator<VerifiedCertificatesQueryDto>
{
    public VerifiedCertificatesQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.To).GreaterThanOrEqualTo(x => x.From).WithMessage(localizer["Validation.EndBeforeStart"])
            .When(x => x.From is not null && x.To is not null);
        RuleFor(x => x.Take).InclusiveBetween(1, 50).WithMessage(localizer["Validation.PageSize", 50]);
    }
}
