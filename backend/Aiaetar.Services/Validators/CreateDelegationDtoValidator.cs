using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.CertificateService.Dtos;

namespace Aiaetar.Services.Validators;

public class CreateDelegationDtoValidator : AbstractValidator<CreateDelegationDto>
{
    public CreateDelegationDtoValidator(IStringLocalizer<SharedResource> localizer, TimeProvider timeProvider)
    {
        RuleFor(x => x.DelegateUserId).NotEmpty().WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.EndsAt).GreaterThan(x => x.StartsAt).WithMessage(localizer["Validation.EndBeforeStart"]);
        RuleFor(x => x.EndsAt).GreaterThan(_ => timeProvider.GetUtcNow().UtcDateTime).WithMessage(localizer["Validation.EndInPast"]);
        RuleFor(x => x).Must(x => (x.EndsAt - x.StartsAt).TotalDays <= DelegationService.MaxDays)
            .WithName("endsAt").WithMessage(localizer["Validation.DelegationTooLong", DelegationService.MaxDays]);
    }
}
