using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Validators;

public class CohortQueryDtoValidator : AbstractValidator<CohortQueryDto>
{
    public CohortQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Type).Must(EnumRules.IsNullOrDefined<CohortType>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.Status).Must(EnumRules.IsNullOrDefined<CohortStatus>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.To).GreaterThanOrEqualTo(x => x.From).WithMessage(localizer["Validation.EndBeforeStart"])
            .When(x => x.From is not null && x.To is not null);
        RuleFor(x => x.PageIndex).GreaterThanOrEqualTo(1).WithMessage(localizer["Validation.PageIndex"]);
        RuleFor(x => x.PageSize).InclusiveBetween(1, PaginationSpecification.MaxPageSize)
            .WithMessage(localizer["Validation.PageSize", PaginationSpecification.MaxPageSize]);
    }
}
