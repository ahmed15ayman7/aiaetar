using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.UserService.Dtos;

namespace Aiaetar.Services.Validators;

public class CreateUserDtoValidator : AbstractValidator<CreateUserDto>
{
    public CreateUserDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .EmailAddress().WithMessage(localizer["Validation.InvalidEmail"])
            .MaximumLength(256).WithMessage(localizer["Validation.MaxLength", 256]);

        RuleFor(x => x.FullName)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);

        RuleFor(x => x.FullNameAr)
            .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);

        RuleFor(x => x.Role)
            .Must(RoleTemplates.Exists).WithMessage(localizer["Validation.UnknownRole"]);

        RuleFor(x => x.PreferredLanguage)
            .Must(UserFieldRules.IsKnownLanguage).WithMessage(localizer["Validation.UnknownLanguage"]);

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MinimumLength(PasswordRules.MinimumLength).WithMessage(localizer["Validation.PasswordTooShort", PasswordRules.MinimumLength])
            .MaximumLength(128).WithMessage(localizer["Validation.MaxLength", 128]);
    }
}
