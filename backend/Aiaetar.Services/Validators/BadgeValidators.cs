using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.BadgeService.Dtos;

using Microsoft.Extensions.Localization;

namespace Aiaetar.Services.Validators;

public class CreateBadgeDtoValidator : AbstractValidator<CreateBadgeDto>
{
    public CreateBadgeDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.FacilityId).NotEmpty().WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.Type).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(24);
        RuleFor(x => x.Scope).MaximumLength(500);
        RuleFor(x => x.ScopeAr).MaximumLength(500);
    }
}

public class UpdateBadgeDtoValidator : AbstractValidator<UpdateBadgeDto>
{
    public UpdateBadgeDtoValidator()
    {
        RuleFor(x => x.Scope).MaximumLength(500);
        RuleFor(x => x.ScopeAr).MaximumLength(500);
    }
}

public class CompleteBadgeConditionDtoValidator : AbstractValidator<CompleteBadgeConditionDto>
{
    public CompleteBadgeConditionDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.FileId).NotEmpty().WithMessage(localizer["Validation.Required"]);
    }
}

public class ApproveBadgeDtoValidator : AbstractValidator<ApproveBadgeDto>
{
    public ApproveBadgeDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.TwoFactorCode).NotEmpty().WithMessage(localizer["Validation.Required"]);
    }
}

public class SuspendBadgeDtoValidator : AbstractValidator<SuspendBadgeDto>
{
    public SuspendBadgeDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Reason).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(500);
        RuleFor(x => x.TwoFactorCode).NotEmpty().WithMessage(localizer["Validation.Required"]);
    }
}

public class WithdrawBadgeDtoValidator : AbstractValidator<WithdrawBadgeDto>
{
    public WithdrawBadgeDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Reason).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(500);
        RuleFor(x => x.TwoFactorCode).NotEmpty().WithMessage(localizer["Validation.Required"]);
    }
}
