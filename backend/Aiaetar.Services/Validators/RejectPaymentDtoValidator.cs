using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Validators;

public class RejectPaymentDtoValidator : AbstractValidator<RejectPaymentDto>
{
    public RejectPaymentDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Reason).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(500).WithMessage(localizer["Validation.MaxLength", 500]);
    }
}
