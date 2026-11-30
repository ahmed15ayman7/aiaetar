using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Validators;

public class UpdateDiscountDtoValidator : AbstractValidator<UpdateDiscountDto>
{
    public UpdateDiscountDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        DiscountRules.Apply(this, x => x.DiscountAmount, x => x.DiscountReason, localizer);
    }
}
