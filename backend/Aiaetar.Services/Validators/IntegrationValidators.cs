using FluentValidation;

using Microsoft.Extensions.Localization;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.IntegrationService.Dtos;

namespace Aiaetar.Services.Validators;

public class CreateApiClientDtoValidator : AbstractValidator<CreateApiClientDto>
{
    public CreateApiClientDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Name).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(120).WithMessage(localizer["Validation.MaxLength", 120]);
        RuleFor(x => x.NameAr).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(120).WithMessage(localizer["Validation.MaxLength", 120]);
        RuleFor(x => x.ContactEmail).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200])
            .EmailAddress().WithMessage(localizer["Validation.InvalidEmail"])
            .When(x => !string.IsNullOrWhiteSpace(x.ContactEmail));
        RuleFor(x => x.Notes).MaximumLength(1000).WithMessage(localizer["Validation.MaxLength", 1000]);
    }
}

public class UpdateApiClientDtoValidator : AbstractValidator<UpdateApiClientDto>
{
    public UpdateApiClientDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Name).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(120).WithMessage(localizer["Validation.MaxLength", 120]);
        RuleFor(x => x.NameAr).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(120).WithMessage(localizer["Validation.MaxLength", 120]);
        RuleFor(x => x.ContactEmail).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200])
            .EmailAddress().WithMessage(localizer["Validation.InvalidEmail"])
            .When(x => !string.IsNullOrWhiteSpace(x.ContactEmail));
        RuleFor(x => x.Notes).MaximumLength(1000).WithMessage(localizer["Validation.MaxLength", 1000]);
    }
}

public class CreateApiKeyDtoValidator : AbstractValidator<CreateApiKeyDto>
{
    public CreateApiKeyDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Label).NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(120).WithMessage(localizer["Validation.MaxLength", 120]);
        RuleFor(x => x.Scopes).NotEmpty().WithMessage(localizer["Integrations.ScopeRequired"])
            .Must(scopes => scopes!.All(ApiScopes.IsKnown)).WithMessage(localizer["Integrations.ScopeUnknown"]);
    }
}
