using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.PeopleService.Dtos;

namespace Aiaetar.Services.Validators;

public class PersonQueryDtoValidator : AbstractValidator<PersonQueryDto>
{
    public PersonQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Search)
            .MaximumLength(100).WithMessage(localizer["Validation.MaxLength", 100]);

        RuleFor(x => x.Role)
            .Must(v => Enum.TryParse<PersonRoleType>(v, true, out _)).WithMessage(localizer["Validation.UnknownPersonRole"])
            .When(x => x.Role is not null);

        RuleFor(x => x.Gender)
            .Must(v => Enum.TryParse<Gender>(v, true, out _)).WithMessage(localizer["Validation.UnknownGender"])
            .When(x => x.Gender is not null);

        RuleFor(x => x.Nationality)
            .Matches("^[A-Za-z]{2}$").WithMessage(localizer["Validation.InvalidNationality"])
            .When(x => x.Nationality is not null);

        RuleFor(x => x.PageIndex)
            .GreaterThanOrEqualTo(1).WithMessage(localizer["Validation.PageIndex"]);

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, PaginationSpecification.MaxPageSize)
            .WithMessage(localizer["Validation.PageSize", PaginationSpecification.MaxPageSize]);
    }
}
