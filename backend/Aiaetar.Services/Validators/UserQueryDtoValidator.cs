using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.UserService.Dtos;

namespace Aiaetar.Services.Validators;

public class UserQueryDtoValidator : AbstractValidator<UserQueryDto>
{
    public UserQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Search)
            .MaximumLength(100).WithMessage(localizer["Validation.MaxLength", 100]);

        RuleFor(x => x.Role)
            .Must(r => RoleTemplates.Exists(r!)).WithMessage(localizer["Validation.UnknownRole"])
            .When(x => !string.IsNullOrEmpty(x.Role));

        RuleFor(x => x.PageIndex)
            .GreaterThanOrEqualTo(1).WithMessage(localizer["Validation.PageIndex"]);

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, PaginationSpecification.MaxPageSize).WithMessage(localizer["Validation.PageSize", PaginationSpecification.MaxPageSize]);
    }
}
