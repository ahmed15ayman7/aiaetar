using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.VerificationService.Dtos;

namespace Aiaetar.Services.Validators;

public class VerificationReportQueryDtoValidator : AbstractValidator<VerificationReportQueryDto>
{
    public VerificationReportQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Status).Must(EnumRules.IsNullOrDefined<VerificationReportStatus>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.PageIndex).GreaterThanOrEqualTo(1).WithMessage(localizer["Validation.PageIndex"]);
        RuleFor(x => x.PageSize).InclusiveBetween(1, PaginationSpecification.MaxPageSize)
            .WithMessage(localizer["Validation.PageSize", PaginationSpecification.MaxPageSize]);
    }
}
