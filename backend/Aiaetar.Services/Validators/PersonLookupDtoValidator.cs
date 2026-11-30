using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.PeopleService.Dtos;

namespace Aiaetar.Services.Validators;

public class PersonLookupDtoValidator : AbstractValidator<PersonLookupDto>
{
    public PersonLookupDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.IdDocumentType)
            .Must(v => Enum.TryParse<IdDocumentType>(v, true, out _)).WithMessage(localizer["Validation.UnknownIdDocumentType"]);

        RuleFor(x => x.IdNumber)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(40).WithMessage(localizer["Validation.MaxLength", 40]);
    }
}
