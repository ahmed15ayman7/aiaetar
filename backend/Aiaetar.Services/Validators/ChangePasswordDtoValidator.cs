using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AuthService.Dtos;

namespace Aiaetar.Services.Validators;

public class ChangePasswordDtoValidator : AbstractValidator<ChangePasswordDto>
{
    public ChangePasswordDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.CurrentPassword)
            .NotEmpty().WithMessage(localizer["Validation.Required"]);

        RuleFor(x => x.NewPassword)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MinimumLength(PasswordRules.MinimumLength).WithMessage(localizer["Validation.PasswordTooShort", PasswordRules.MinimumLength])
            .MaximumLength(128).WithMessage(localizer["Validation.MaxLength", 128])
            .NotEqual(x => x.CurrentPassword).WithMessage(localizer["Validation.PasswordSameAsCurrent"]);
    }
}
