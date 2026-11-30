using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.CertificateService.Dtos;

namespace Aiaetar.Services.Validators;

public class BulkApproveDtoValidator : AbstractValidator<BulkApproveDto>
{
    public BulkApproveDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.CertificateIds).NotEmpty().WithMessage(localizer["Validation.Required"])
            .Must(ids => ids.Count <= CertificateService.MaxBulk).WithMessage(localizer["Validation.BulkLimit", CertificateService.MaxBulk]);
        RuleFor(x => x.TwoFactorCode).Must(TwoFactorCodeRules.IsSixDigits).WithMessage(localizer["Validation.TwoFactorCodeFormat"]);
    }
}
