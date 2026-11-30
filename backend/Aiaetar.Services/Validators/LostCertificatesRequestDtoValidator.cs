using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.VerificationService.Dtos;

namespace Aiaetar.Services.Validators;

public class LostCertificatesRequestDtoValidator : AbstractValidator<LostCertificatesRequestDto>
{
    public LostCertificatesRequestDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.IdNumber).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(32).WithMessage(localizer["Validation.MaxLength", 32]);
        RuleFor(x => x.IdType).Must(EnumRules.IsNullOrDefined<IdDocumentType>).WithMessage(localizer["Validation.UnknownValue"]);
    }
}
