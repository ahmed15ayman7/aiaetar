using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.VerificationService.Dtos;

namespace Aiaetar.Services.Validators;

public class VerificationSearchDtoValidator : AbstractValidator<VerificationSearchDto>
{
    public VerificationSearchDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        // Exactly one of the two: a serial or an ID number.
        RuleFor(x => x).Must(x => string.IsNullOrWhiteSpace(x.Serial) != string.IsNullOrWhiteSpace(x.IdNumber))
            .WithName("serial").WithMessage(localizer["Verification.SerialOrIdNumber"]);
        RuleFor(x => x.Serial).MaximumLength(32).WithMessage(localizer["Validation.MaxLength", 32]);
        RuleFor(x => x.IdNumber).MaximumLength(32).WithMessage(localizer["Validation.MaxLength", 32]);
        RuleFor(x => x.IdType).Must(EnumRules.IsNullOrDefined<IdDocumentType>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.FirstName).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(100).WithMessage(localizer["Validation.MaxLength", 100]);
    }
}
