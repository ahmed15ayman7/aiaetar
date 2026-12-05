using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.BulkIssueService.Dtos;

namespace Aiaetar.Services.Validators;

public class ConfirmBulkIssueDtoValidator : AbstractValidator<ConfirmBulkIssueDto>
{
    public ConfirmBulkIssueDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.EligibilityConfirmed).Equal(true).WithMessage(localizer["BulkIssue.EligibilityRequired"]);
    }
}
