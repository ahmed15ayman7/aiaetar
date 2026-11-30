using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.VerificationService.Dtos;

namespace Aiaetar.Services.Validators;

public class ReviewVerificationReportDtoValidator : AbstractValidator<ReviewVerificationReportDto>
{
    public ReviewVerificationReportDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Note).MaximumLength(1000).WithMessage(localizer["Validation.MaxLength", 1000]);
    }
}
