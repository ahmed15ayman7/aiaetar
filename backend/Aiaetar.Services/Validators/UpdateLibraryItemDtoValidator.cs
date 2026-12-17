using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.LibraryService.Dtos;

namespace Aiaetar.Services.Validators;

public class UpdateLibraryItemDtoValidator : AbstractValidator<UpdateLibraryItemDto>
{
    public UpdateLibraryItemDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Title).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.TitleAr).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.Kind).IsInEnum().WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.Summary).MaximumLength(1000).WithMessage(localizer["Validation.MaxLength", 1000]);
        RuleFor(x => x.PageCount).GreaterThan(0).When(x => x.PageCount != null).WithMessage(localizer["Validation.UnknownValue"]);
    }
}
