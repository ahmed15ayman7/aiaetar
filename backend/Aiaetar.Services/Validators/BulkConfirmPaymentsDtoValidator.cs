using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Validators;

public class BulkConfirmPaymentsDtoValidator : AbstractValidator<BulkConfirmPaymentsDto>
{
    public BulkConfirmPaymentsDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.EnrollmentIds).NotEmpty().WithMessage(localizer["Validation.Required"])
            .Must(ids => ids.Count <= EnrollmentService.MaxBulk).WithMessage(localizer["Validation.BulkLimit", EnrollmentService.MaxBulk]);
        RuleFor(x => x.TwoFactorCode).Must(TwoFactorCodeRules.IsSixDigits).WithMessage(localizer["Validation.TwoFactorCodeFormat"]);
    }
}
