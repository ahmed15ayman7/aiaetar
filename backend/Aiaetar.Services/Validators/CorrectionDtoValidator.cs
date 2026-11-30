using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.CertificateService.Dtos;

namespace Aiaetar.Services.Validators;

public class CorrectionDtoValidator : AbstractValidator<CorrectionDto>
{
    public CorrectionDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Reason).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(1000).WithMessage(localizer["Validation.MaxLength", 1000]);

        // CERT-F06: no correction goes to approval without a supporting document.
        RuleFor(x => x.SupportingDocumentFileId).NotEmpty().WithMessage(localizer["Validation.SupportingDocumentRequired"]);
        RuleFor(x => x.SupportingDocumentRef).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.HolderName).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200])
            .Matches(@"^[A-Za-z][A-Za-z .'\-]*$").WithMessage(localizer["Validation.LatinName"]).When(x => x.HolderName is not null);
        RuleFor(x => x.HolderNameAr).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.ProgramTitle).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.ProgramTitleAr).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.Hours).InclusiveBetween(1, 2000).WithMessage(localizer["Validation.Range", 1, 2000]).When(x => x.Hours is not null);
        RuleFor(x => x.EndDate).GreaterThanOrEqualTo(x => x.StartDate).WithMessage(localizer["Validation.EndBeforeStart"])
            .When(x => x.StartDate is not null && x.EndDate is not null);
    }
}
