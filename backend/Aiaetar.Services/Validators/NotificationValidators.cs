using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.NotificationService.Dtos;

using Microsoft.Extensions.Localization;

namespace Aiaetar.Services.Validators;

// A template with no subject or no body sends an empty message, so neither is allowed to be saved blank. The
// lengths are the columns' own: the body column holds 4000 characters, so a larger cap would accept text the
// database cannot keep.
public class UpdateEmailTemplateDtoValidator : AbstractValidator<UpdateEmailTemplateDto>
{
    public UpdateEmailTemplateDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.SubjectAr)
            .NotEmpty().WithMessage(localizer["Validation.EmailSubjectRequired"])
            .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.SubjectEn)
            .NotEmpty().WithMessage(localizer["Validation.EmailSubjectRequired"])
            .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);

        RuleFor(x => x.BodyAr)
            .NotEmpty().WithMessage(localizer["Validation.EmailBodyRequired"])
            .MaximumLength(4000).WithMessage(localizer["Validation.MaxLength", 4000]);
        RuleFor(x => x.BodyEn)
            .NotEmpty().WithMessage(localizer["Validation.EmailBodyRequired"])
            .MaximumLength(4000).WithMessage(localizer["Validation.MaxLength", 4000]);

        RuleFor(x => x.ButtonAr).MaximumLength(60).WithMessage(localizer["Validation.MaxLength", 60]);
        RuleFor(x => x.ButtonEn).MaximumLength(60).WithMessage(localizer["Validation.MaxLength", 60]);
    }
}
