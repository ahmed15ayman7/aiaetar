using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.PeopleService.Dtos;

namespace Aiaetar.Services.Validators;

public class NameSuggestionQueryDtoValidator : AbstractValidator<NameSuggestionQueryDto>
{
    public NameSuggestionQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.ArabicName)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
    }
}
