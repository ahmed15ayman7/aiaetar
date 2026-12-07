using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Validators;

public abstract class ProgramFieldsValidator<T> : AbstractValidator<T>
    where T : ProgramFieldsDto
{
    protected ProgramFieldsValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Code)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .Matches("^[A-Za-z0-9-]{3,32}$").WithMessage(localizer["Validation.ProgramCode"]);
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.TitleAr).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.Description).MaximumLength(4000).WithMessage(localizer["Validation.MaxLength", 4000]);
        RuleFor(x => x.DescriptionAr).MaximumLength(4000).WithMessage(localizer["Validation.MaxLength", 4000]);
        RuleFor(x => x.Category).Must(EnumRules.IsDefined<ProgramCategory>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.Status).Must(EnumRules.IsDefined<ProgramStatus>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.Hours).InclusiveBetween(1, 2000).WithMessage(localizer["Validation.Range", 1, 2000])
            .When(x => x.Hours is not null);
        RuleFor(x => x.Delivery).Must(EnumRules.IsDefined<ProgramDelivery>).WithMessage(localizer["Validation.UnknownValue"])
            .When(x => x.Delivery is not null);
        RuleFor(x => x.Level).Must(EnumRules.IsDefined<ProgramLevel>).WithMessage(localizer["Validation.UnknownValue"])
            .When(x => x.Level is not null);
        RuleFor(x => x.SiteCategory).Must(EnumRules.IsDefined<ProgramSiteCategory>).WithMessage(localizer["Validation.UnknownValue"])
            .When(x => x.SiteCategory is not null);
        RuleFor(x => x.ImagePath).MaximumLength(400).WithMessage(localizer["Validation.MaxLength", 400]);
        RuleFor(x => x.ValidityMonths).InclusiveBetween(1, 120).WithMessage(localizer["Validation.Range", 1, 120])
            .When(x => x.ValidityMonths is not null);
        RuleFor(x => x.Fee).InclusiveBetween(0, 1_000_000).WithMessage(localizer["Validation.Range", 0, 1_000_000]);
    }
}
