using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ContactMessageService.Dtos;

using Microsoft.Extensions.Localization;

namespace Aiaetar.Services.Validators;

// The same rules the site's own route applies today: every field required, four size caps, and a real address. The
// hidden Website field is not validated here: a filled honeypot is answered as success by the service.
public class CreateContactMessageDtoValidator : AbstractValidator<CreateContactMessageDto>
{
    public CreateContactMessageDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(120).WithMessage(localizer["Validation.MaxLength", 120]);
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200])
            .EmailAddress().WithMessage(localizer["Validation.InvalidEmail"]);
        RuleFor(x => x.Phone)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(40).WithMessage(localizer["Validation.MaxLength", 40]);
        RuleFor(x => x.Message)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(4000).WithMessage(localizer["Validation.MaxLength", 4000]);
    }
}
