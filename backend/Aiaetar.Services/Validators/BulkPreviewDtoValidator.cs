using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Validators;

public class BulkPreviewDtoValidator : AbstractValidator<BulkPreviewDto>
{
    public BulkPreviewDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.EnrollmentIds).NotEmpty().WithMessage(localizer["Validation.Required"])
            .Must(ids => ids.Count <= EnrollmentService.MaxBulk).WithMessage(localizer["Validation.BulkLimit", EnrollmentService.MaxBulk]);
    }
}
