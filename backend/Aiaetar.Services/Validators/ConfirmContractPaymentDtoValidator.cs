using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Validators;

public class ConfirmContractPaymentDtoValidator : AbstractValidator<ConfirmContractPaymentDto>
{
    public ConfirmContractPaymentDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.PaymentRef).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(64).WithMessage(localizer["Validation.MaxLength", 64]);
        RuleFor(x => x.TwoFactorCode).Must(TwoFactorCodeRules.IsSixDigits).WithMessage(localizer["Validation.TwoFactorCodeFormat"]);
    }
}
