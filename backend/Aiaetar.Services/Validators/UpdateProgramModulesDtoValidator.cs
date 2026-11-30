using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Validators;

public class UpdateProgramModulesDtoValidator : AbstractValidator<UpdateProgramModulesDto>
{
    public UpdateProgramModulesDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Modules.Count).LessThanOrEqualTo(100).WithMessage(localizer["Validation.Range", 0, 100]).OverridePropertyName("modules");
        RuleForEach(x => x.Modules).ChildRules(m =>
        {
            m.RuleFor(x => x.Title).NotEmpty().WithMessage(localizer["Validation.Required"])
                .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
            m.RuleFor(x => x.TitleAr).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
            m.RuleFor(x => x.Hours).InclusiveBetween(0, 1000).WithMessage(localizer["Validation.Range", 0, 1000]);
            m.RuleFor(x => x.Objectives).MaximumLength(2000).WithMessage(localizer["Validation.MaxLength", 2000]);
            m.RuleFor(x => x.ObjectivesAr).MaximumLength(2000).WithMessage(localizer["Validation.MaxLength", 2000]);
        });
    }
}
