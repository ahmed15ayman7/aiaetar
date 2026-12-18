using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.GroupIssueService.Dtos;

namespace Aiaetar.Services.Validators;

public class GroupIssueDtoValidator : AbstractValidator<GroupIssueDto>
{
    public const int MaxPeople = 100;

    public GroupIssueDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.TemplateCode).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(8).WithMessage(localizer["Validation.MaxLength", 8]);
        RuleFor(x => x.PersonIds).NotEmpty().WithMessage(localizer["GroupIssue.NoPeople"])
            .Must(ids => ids.Count <= MaxPeople).WithMessage(localizer["Validation.Range", 1, MaxPeople])
            .Must(ids => ids.All(id => id != Guid.Empty)).WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.CourseTitle).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
        RuleFor(x => x.Fields.Count).LessThanOrEqualTo(20).WithMessage(localizer["Validation.Range", 0, 20]).OverridePropertyName("fields");
        RuleFor(x => x.EligibilityConfirmed).Equal(true).WithMessage(localizer["Validation.Required"]);
    }
}
