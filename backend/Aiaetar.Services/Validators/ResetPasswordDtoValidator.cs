using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AuthService.Dtos;

namespace Aiaetar.Services.Validators;

public class ResetPasswordDtoValidator : AbstractValidator<ResetPasswordDto>
{
    public ResetPasswordDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.UserId).NotEmpty().WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.Token)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(2000).WithMessage(localizer["Validation.MaxLength", 2000]);
        RuleFor(x => x.NewPassword)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MinimumLength(PasswordRules.MinimumLength).WithMessage(localizer["Validation.PasswordTooShort", PasswordRules.MinimumLength])
            .MaximumLength(128).WithMessage(localizer["Validation.MaxLength", 128]);
    }
}
