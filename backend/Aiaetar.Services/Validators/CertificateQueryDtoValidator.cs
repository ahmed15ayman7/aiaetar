using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.CertificateService.Dtos;

namespace Aiaetar.Services.Validators;

public class CertificateQueryDtoValidator : AbstractValidator<CertificateQueryDto>
{
    private static readonly string[] Statuses = ["draft", "pendingapproval", "returned", "issued", "suspended", "revoked", "expired"];

    public CertificateQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Status).Must(s => s is null || Statuses.Contains(s.ToLowerInvariant())).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.TemplateCode).MaximumLength(8).WithMessage(localizer["Validation.MaxLength", 8]);
        RuleFor(x => x.Search).MaximumLength(100).WithMessage(localizer["Validation.MaxLength", 100]);
        RuleFor(x => x.ExpiringWithinDays).InclusiveBetween(1, 365).WithMessage(localizer["Validation.Range", 1, 365])
            .When(x => x.ExpiringWithinDays is not null);
        RuleFor(x => x.IssuedTo).GreaterThanOrEqualTo(x => x.IssuedFrom).WithMessage(localizer["Validation.EndBeforeStart"])
            .When(x => x.IssuedFrom is not null && x.IssuedTo is not null);
        RuleFor(x => x.PageIndex).GreaterThanOrEqualTo(1).WithMessage(localizer["Validation.PageIndex"]);
        RuleFor(x => x.PageSize).InclusiveBetween(1, PaginationSpecification.MaxPageSize)
            .WithMessage(localizer["Validation.PageSize", PaginationSpecification.MaxPageSize]);
    }
}
