using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.BulkIssueService.Dtos;

namespace Aiaetar.Services.Validators;

public class CreateBulkIssueDtoValidator : AbstractValidator<CreateBulkIssueDto>
{
    public CreateBulkIssueDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.CohortId).NotEmpty().WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.TemplateCode).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(8).WithMessage(localizer["Validation.MaxLength", 8]);
        RuleFor(x => x.Fields.Count).LessThanOrEqualTo(20).WithMessage(localizer["Validation.Range", 0, 20]).OverridePropertyName("fields");
        RuleForEach(x => x.Fields.Values).MaximumLength(500).WithMessage(localizer["Validation.MaxLength", 500]).OverridePropertyName("fields");
    }
}
