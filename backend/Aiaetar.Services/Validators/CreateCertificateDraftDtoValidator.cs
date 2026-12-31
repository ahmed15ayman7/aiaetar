using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.CertificateService.Dtos;

namespace Aiaetar.Services.Validators;

public class CreateCertificateDraftDtoValidator : AbstractValidator<CreateCertificateDraftDto>
{
    public CreateCertificateDraftDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.TemplateCode).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(8).WithMessage(localizer["Validation.MaxLength", 8]);
        RuleFor(x => x.PersonId).NotEmpty().When(x => x.FacilityId is null)
            .WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.FacilityId).Empty().When(x => x.PersonId is not null)
            .WithMessage(localizer["Certificates.OneHolder"]);
        RuleFor(x => x.VerifyCode).Matches("^\\s*[0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{10}\\s*$")
            .When(x => !string.IsNullOrEmpty(x.VerifyCode)).WithMessage(localizer["Documents.CodeInvalid"]);
        RuleFor(x => x.Fields.Count).LessThanOrEqualTo(20).WithMessage(localizer["Validation.Range", 0, 20]).OverridePropertyName("fields");
    }
}
