using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.CertificateService.Dtos;

namespace Aiaetar.Services.Validators;

public class UpdateCertificateDraftDtoValidator : AbstractValidator<UpdateCertificateDraftDto>
{
    public UpdateCertificateDraftDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Fields.Count).LessThanOrEqualTo(20).WithMessage(localizer["Validation.Range", 0, 20]).OverridePropertyName("fields");
    }
}
