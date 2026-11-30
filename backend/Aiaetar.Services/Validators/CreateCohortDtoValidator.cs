using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Validators;

public class CreateCohortDtoValidator : CohortFieldsValidator<CreateCohortDto>
{
    public CreateCohortDtoValidator(IStringLocalizer<SharedResource> localizer)
        : base(localizer)
    {
        RuleFor(x => x.ProgramId).NotEmpty().WithMessage(localizer["Validation.Required"]);
    }
}
