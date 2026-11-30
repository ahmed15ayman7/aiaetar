using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Validators;

public class ProgramQueryDtoValidator : AbstractValidator<ProgramQueryDto>
{
    public ProgramQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Search).MaximumLength(100).WithMessage(localizer["Validation.MaxLength", 100]);
        RuleFor(x => x.Category).Must(EnumRules.IsNullOrDefined<ProgramCategory>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.Status).Must(EnumRules.IsNullOrDefined<ProgramStatus>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.PageIndex).GreaterThanOrEqualTo(1).WithMessage(localizer["Validation.PageIndex"]);
        RuleFor(x => x.PageSize).InclusiveBetween(1, PaginationSpecification.MaxPageSize)
            .WithMessage(localizer["Validation.PageSize", PaginationSpecification.MaxPageSize]);
    }
}
