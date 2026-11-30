using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.UserService.Dtos;

namespace Aiaetar.Services.Validators;

public class UpdateUserPermissionsDtoValidator : AbstractValidator<UpdateUserPermissionsDto>
{
    public UpdateUserPermissionsDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleForEach(x => x.Grants)
            .Must(Permissions.Exists).WithMessage(localizer["Validation.UnknownPermission"]);

        RuleForEach(x => x.Denials)
            .Must(Permissions.Exists).WithMessage(localizer["Validation.UnknownPermission"]);

        RuleFor(x => x)
            .Must(x => !x.Grants.Intersect(x.Denials).Any())
            .WithName("grants")
            .WithMessage(localizer["Validation.PermissionGrantedAndDenied"]);
    }
}
