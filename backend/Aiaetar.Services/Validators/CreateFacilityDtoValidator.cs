using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.FacilityService.Dtos;

using Microsoft.Extensions.Localization;

namespace Aiaetar.Services.Validators;

public class CreateFacilityDtoValidator : AbstractValidator<CreateFacilityDto>
{
    public CreateFacilityDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameAr).MaximumLength(200);
        RuleFor(x => x.CommercialRegister).MaximumLength(50);
        RuleFor(x => x.Activity).MaximumLength(200);
        RuleFor(x => x.ActivityAr).MaximumLength(200);
        RuleFor(x => x.Sites).MaximumLength(500);
        RuleFor(x => x.SitesAr).MaximumLength(500);
        RuleFor(x => x.Email).EmailAddress().MaximumLength(256).When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.Phone).MaximumLength(32);
        RuleFor(x => x.Address).MaximumLength(300);
        RuleFor(x => x.AddressAr).MaximumLength(300);
        RuleFor(x => x.ContractNumber).MaximumLength(50);
        RuleFor(x => x.ContractEndsOn).GreaterThanOrEqualTo(x => x.ContractStartsOn).WithMessage(localizer["Validation.EndBeforeStart"])
            .When(x => x.ContractStartsOn is not null && x.ContractEndsOn is not null);
    }
}

public class UpdateFacilityDtoValidator : AbstractValidator<UpdateFacilityDto>
{
    public UpdateFacilityDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        Include(new CreateFacilityDtoValidator(localizer));
    }
}
