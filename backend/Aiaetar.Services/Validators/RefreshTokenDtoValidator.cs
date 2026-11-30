using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AuthService.Dtos;

namespace Aiaetar.Services.Validators;

public class RefreshTokenDtoValidator : AbstractValidator<RefreshTokenDto>
{
    public RefreshTokenDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.RefreshToken)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(256).WithMessage(localizer["Validation.MaxLength", 256]);
    }
}
