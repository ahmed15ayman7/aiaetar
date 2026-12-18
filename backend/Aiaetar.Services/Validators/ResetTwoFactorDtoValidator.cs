using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AuthService.Dtos;

namespace Aiaetar.Services.Validators;

public class ResetTwoFactorDtoValidator : AbstractValidator<ResetTwoFactorDto>
{
    public ResetTwoFactorDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Code)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(32).WithMessage(localizer["Validation.MaxLength", 32]);
    }
}
