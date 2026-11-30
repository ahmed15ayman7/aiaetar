using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.VerificationService.Dtos;

namespace Aiaetar.Services.Validators;

public class CreateVerificationReportDtoValidator : AbstractValidator<CreateVerificationReportDto>
{
    public CreateVerificationReportDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Name).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.Organization).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.Email).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200])
            .EmailAddress().WithMessage(localizer["Validation.InvalidEmail"]);
        RuleFor(x => x.Note).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(2000).WithMessage(localizer["Validation.MaxLength", 2000]);
        RuleFor(x => x.TriedValue).MaximumLength(64).WithMessage(localizer["Validation.MaxLength", 64]);
    }
}
