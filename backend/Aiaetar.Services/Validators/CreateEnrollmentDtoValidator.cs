using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Validators;

public class CreateEnrollmentDtoValidator : AbstractValidator<CreateEnrollmentDto>
{
    public CreateEnrollmentDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.PersonId).NotEmpty().WithMessage(localizer["Validation.Required"]);
        DiscountRules.Apply(this, x => x.DiscountAmount, x => x.DiscountReason, localizer);
    }
}
