using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AuthService.Dtos;

namespace Aiaetar.Services.Validators;

public class LoginDtoValidator : AbstractValidator<LoginDto>
{
    public LoginDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .EmailAddress().WithMessage(localizer["Validation.InvalidEmail"])
            .MaximumLength(256).WithMessage(localizer["Validation.MaxLength", 256]);

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(256).WithMessage(localizer["Validation.MaxLength", 256]);
    }
}
