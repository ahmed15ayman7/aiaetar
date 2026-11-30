using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.UserService.Dtos;

namespace Aiaetar.Services.Validators;

public class UpdateUserDtoValidator : AbstractValidator<UpdateUserDto>
{
    public UpdateUserDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.FullName)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);

        RuleFor(x => x.FullNameAr)
            .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);

        RuleFor(x => x.Role)
            .Must(RoleTemplates.Exists).WithMessage(localizer["Validation.UnknownRole"]);

        RuleFor(x => x.PreferredLanguage)
            .Must(UserFieldRules.IsKnownLanguage).WithMessage(localizer["Validation.UnknownLanguage"]);
    }
}
