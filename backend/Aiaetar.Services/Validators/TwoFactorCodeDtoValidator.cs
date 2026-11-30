using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AuthService.Dtos;

namespace Aiaetar.Services.Validators;

public class TwoFactorCodeDtoValidator : AbstractValidator<TwoFactorCodeDto>
{
    public TwoFactorCodeDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Code)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .Must(TwoFactorCodeRules.IsSixDigits).WithMessage(localizer["Validation.TwoFactorCodeFormat"]);
    }
}
