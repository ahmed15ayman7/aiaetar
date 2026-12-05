using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ReportService.Dtos;

namespace Aiaetar.Services.Validators;

public class ReportsQueryDtoValidator : AbstractValidator<ReportsQueryDto>
{
    public ReportsQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        // The registers start in 2026; a year far outside that is a typo, not a period.
        RuleFor(x => x.Year).InclusiveBetween(2020, 2100).When(x => x.Year != null)
            .WithMessage(localizer["Validation.UnknownValue"]);
    }
}
