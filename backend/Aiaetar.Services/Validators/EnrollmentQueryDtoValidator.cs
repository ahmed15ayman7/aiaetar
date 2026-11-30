using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Validators;

public class EnrollmentQueryDtoValidator : AbstractValidator<EnrollmentQueryDto>
{
    public EnrollmentQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.PaymentStatus).Must(EnumRules.IsNullOrDefined<PaymentStatus>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.CohortType).Must(EnumRules.IsNullOrDefined<CohortType>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.Status).Must(EnumRules.IsNullOrDefined<EnrollmentStatus>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.PageIndex).GreaterThanOrEqualTo(1).WithMessage(localizer["Validation.PageIndex"]);
        RuleFor(x => x.PageSize).InclusiveBetween(1, PaginationSpecification.MaxPageSize)
            .WithMessage(localizer["Validation.PageSize", PaginationSpecification.MaxPageSize]);
    }
}
