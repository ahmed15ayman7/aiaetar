using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Validators;

public abstract class CohortFieldsValidator<T> : AbstractValidator<T>
    where T : CohortFieldsDto
{
    protected CohortFieldsValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Type).Must(EnumRules.IsDefined<CohortType>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.Status).Must(EnumRules.IsDefined<CohortStatus>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.StartDate).NotEmpty().WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.EndDate).GreaterThanOrEqualTo(x => x.StartDate).WithMessage(localizer["Validation.EndBeforeStart"]);
        RuleFor(x => x.Location).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.LocationAr).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.Capacity).InclusiveBetween(1, 1000).WithMessage(localizer["Validation.Range", 1, 1000])
            .When(x => x.Capacity is not null);
        RuleFor(x => x.Fee).InclusiveBetween(0, 1_000_000).WithMessage(localizer["Validation.Range", 0, 1_000_000])
            .When(x => x.Fee is not null);
        RuleFor(x => x.FacilityName)
            .NotEmpty().WithMessage(localizer["Validation.FacilityRequired"])
            .When(x => string.Equals(x.Type, nameof(CohortType.Contract), StringComparison.OrdinalIgnoreCase));
        RuleFor(x => x.FacilityName).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.FacilityNameAr).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.ContractAmount).InclusiveBetween(0, 100_000_000).WithMessage(localizer["Validation.Range", 0, 100_000_000])
            .When(x => x.ContractAmount is not null);
        RuleFor(x => x.TrainerIds.Count).LessThanOrEqualTo(20).WithMessage(localizer["Validation.Range", 0, 20]).OverridePropertyName("trainerIds");
    }
}
