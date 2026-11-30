using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;

namespace Aiaetar.Services.Validators;

// Scope: a discount or grant is recorded with its amount and reason, so revenue reports can explain the gap.
public static class DiscountRules
{
    public static void Apply<T>(AbstractValidator<T> validator, System.Linq.Expressions.Expression<Func<T, decimal>> amount,
        System.Linq.Expressions.Expression<Func<T, string?>> reason, IStringLocalizer<SharedResource> localizer)
    {
        var amountOf = amount.Compile();
        validator.RuleFor(amount).InclusiveBetween(0, 1_000_000).WithMessage(localizer["Validation.Range", 0, 1_000_000]);
        validator.RuleFor(reason).NotEmpty().WithMessage(localizer["Validation.DiscountReasonRequired"]).When(x => amountOf(x) > 0);
        validator.RuleFor(reason).MaximumLength(500).WithMessage(localizer["Validation.MaxLength", 500]);
    }
}
