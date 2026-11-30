using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AuthService.Dtos;

namespace Aiaetar.Services.Validators;

public class TwoFactorLoginDtoValidator : AbstractValidator<TwoFactorLoginDto>
{
    public TwoFactorLoginDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.ChallengeToken)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(128).WithMessage(localizer["Validation.MaxLength", 128]);

        RuleFor(x => x)
            .Must(x => string.IsNullOrWhiteSpace(x.Code) != string.IsNullOrWhiteSpace(x.RecoveryCode))
            .WithName("code")
            .WithMessage(localizer["Validation.TwoFactorOneOf"]);

        RuleFor(x => x.Code)
            .Must(TwoFactorCodeRules.IsSixDigits).WithMessage(localizer["Validation.TwoFactorCodeFormat"])
            .When(x => !string.IsNullOrWhiteSpace(x.Code));

        RuleFor(x => x.RecoveryCode)
            .MaximumLength(32).WithMessage(localizer["Validation.MaxLength", 32]);
    }
}
