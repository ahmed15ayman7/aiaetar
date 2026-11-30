using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Validators;

public class SubmitReceiptDtoValidator : AbstractValidator<SubmitReceiptDto>
{
    public SubmitReceiptDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.PaymentRef).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(64).WithMessage(localizer["Validation.MaxLength", 64]);
        RuleFor(x => x.PaidAmount).InclusiveBetween(0.01m, 1_000_000).WithMessage(localizer["Validation.Range", 0.01, 1_000_000]);
    }
}
