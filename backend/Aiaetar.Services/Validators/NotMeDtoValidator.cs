using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AuthService.Dtos;

namespace Aiaetar.Services.Validators;

public class NotMeDtoValidator : AbstractValidator<NotMeDto>
{
    public NotMeDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Token)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(300).WithMessage(localizer["Validation.MaxLength", 300]);
    }
}
