using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.VerificationService.Dtos;

namespace Aiaetar.Services.Validators;

public class VerificationAttemptQueryDtoValidator : AbstractValidator<VerificationAttemptQueryDto>
{
    public VerificationAttemptQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Result).Must(EnumRules.IsNullOrDefined<VerificationResult>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.To).GreaterThanOrEqualTo(x => x.From).WithMessage(localizer["Validation.EndBeforeStart"])
            .When(x => x.From is not null && x.To is not null);
        RuleFor(x => x.PageIndex).GreaterThanOrEqualTo(1).WithMessage(localizer["Validation.PageIndex"]);
        RuleFor(x => x.PageSize).InclusiveBetween(1, PaginationSpecification.MaxPageSize)
            .WithMessage(localizer["Validation.PageSize", PaginationSpecification.MaxPageSize]);
    }
}
