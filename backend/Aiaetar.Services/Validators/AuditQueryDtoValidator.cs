using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AuditService.Dtos;

namespace Aiaetar.Services.Validators;

public class AuditQueryDtoValidator : AbstractValidator<AuditQueryDto>
{
    public AuditQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Action).MaximumLength(48).WithMessage(localizer["Validation.MaxLength", 48]);
        RuleFor(x => x.Entity).MaximumLength(64).WithMessage(localizer["Validation.MaxLength", 64]);
        RuleFor(x => x.EntityId).MaximumLength(80).WithMessage(localizer["Validation.MaxLength", 80]);
        RuleFor(x => x.OperationId).MaximumLength(64).WithMessage(localizer["Validation.MaxLength", 64]);
        RuleFor(x => x.To).GreaterThanOrEqualTo(x => x.From).WithMessage(localizer["Validation.EndBeforeStart"])
            .When(x => x.From is not null && x.To is not null);
        RuleFor(x => x.PageIndex).GreaterThanOrEqualTo(1).WithMessage(localizer["Validation.PageIndex"]);
        RuleFor(x => x.PageSize).InclusiveBetween(1, PaginationSpecification.MaxPageSize)
            .WithMessage(localizer["Validation.PageSize", PaginationSpecification.MaxPageSize]);
    }
}
