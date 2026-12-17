using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.PasskeyService.Dtos;

namespace Aiaetar.Services.Validators;

public class AddPasskeyDtoValidator : AbstractValidator<AddPasskeyDto>
{
    public AddPasskeyDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.RequestId).NotEmpty().WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.Credential).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(16_000).WithMessage(localizer["Validation.MaxLength", 16_000]);
        RuleFor(x => x.Name).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(60).WithMessage(localizer["Validation.MaxLength", 60]);
        RuleFor(x => x.CurrentPassword).NotEmpty().WithMessage(localizer["Validation.Required"]);
    }
}

public class PasskeyLoginDtoValidator : AbstractValidator<PasskeyLoginDto>
{
    public PasskeyLoginDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.RequestId).NotEmpty().WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.Credential).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(16_000).WithMessage(localizer["Validation.MaxLength", 16_000]);
    }
}
