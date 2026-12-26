using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ContactMessageService.Dtos;

namespace Aiaetar.Services.Validators;

public class ExportRegistrationsDtoValidator : AbstractValidator<ExportRegistrationsDto>
{
    public ExportRegistrationsDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.TwoFactorCode).NotEmpty().WithMessage(localizer["Validation.Required"]);
    }
}
