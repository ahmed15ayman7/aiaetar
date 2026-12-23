using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.TrainerService.Dtos;

namespace Aiaetar.Services.Validators;

public class TrainerQueryDtoValidator : AbstractValidator<TrainerQueryDto>
{
    public TrainerQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.PageIndex).GreaterThanOrEqualTo(1).WithMessage(localizer["Validation.PageIndex"]);
        RuleFor(x => x.PageSize).InclusiveBetween(1, PaginationSpecification.MaxPageSize)
            .WithMessage(localizer["Validation.PageSize", PaginationSpecification.MaxPageSize]);
    }
}

public class SaveTrainerProfileDtoValidator : AbstractValidator<SaveTrainerProfileDto>
{
    public SaveTrainerProfileDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.FullName).NotEmpty().MaximumLength(200).WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.FullNameAr).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.Title).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.TitleAr).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.Bio).MaximumLength(4000).WithMessage(localizer["Validation.MaxLength", 4000]);
        RuleFor(x => x.BioAr).MaximumLength(4000).WithMessage(localizer["Validation.MaxLength", 4000]);
        RuleFor(x => x.DisplayOrder).GreaterThanOrEqualTo(0).WithMessage(localizer["Validation.UnknownValue"]);
    }
}
