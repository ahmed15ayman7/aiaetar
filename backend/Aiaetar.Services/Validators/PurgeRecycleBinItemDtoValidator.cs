using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.RecycleBinService.Dtos;

namespace Aiaetar.Services.Validators;

public class PurgeRecycleBinItemDtoValidator : AbstractValidator<PurgeRecycleBinItemDto>
{
    public PurgeRecycleBinItemDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.TwoFactorCode).Must(TwoFactorCodeRules.IsSixDigits).WithMessage(localizer["Validation.TwoFactorCodeFormat"]);
    }
}
