using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.CertificateService.Dtos;

namespace Aiaetar.Services.Validators;

public class BulkApprovePreviewDtoValidator : AbstractValidator<BulkApprovePreviewDto>
{
    public BulkApprovePreviewDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.CertificateIds).NotEmpty().WithMessage(localizer["Validation.Required"])
            .Must(ids => ids.Count <= CertificateService.MaxBulk).WithMessage(localizer["Validation.BulkLimit", CertificateService.MaxBulk]);
    }
}
