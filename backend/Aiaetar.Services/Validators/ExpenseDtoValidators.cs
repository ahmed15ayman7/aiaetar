using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ExpenseService.Dtos;

namespace Aiaetar.Services.Validators;

public class ExpenseQueryDtoValidator : AbstractValidator<ExpenseQueryDto>
{
    public ExpenseQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Status).Must(s => s is null or "Paid" or "Scheduled" or "Overdue").WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.Category).IsInEnum().When(x => x.Category != null).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.PageIndex).GreaterThanOrEqualTo(1).WithMessage(localizer["Validation.PageIndex"]);
        RuleFor(x => x.PageSize).InclusiveBetween(1, PaginationSpecification.MaxPageSize)
            .WithMessage(localizer["Validation.PageSize", PaginationSpecification.MaxPageSize]);
    }
}

public class CreateExpenseDtoValidator : AbstractValidator<CreateExpenseDto>
{
    public CreateExpenseDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Category).IsInEnum().WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.Description).NotEmpty().MaximumLength(500).WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.Amount).GreaterThan(0).WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.DueAt).NotEmpty().WithMessage(localizer["Validation.Required"]);
    }
}

public class LibraryQueryDtoValidator : AbstractValidator<Aiaetar.Services.Services.LibraryService.Dtos.LibraryQueryDto>
{
    public LibraryQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Kind).IsInEnum().When(x => x.Kind != null).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.PageIndex).GreaterThanOrEqualTo(1).WithMessage(localizer["Validation.PageIndex"]);
        RuleFor(x => x.PageSize).InclusiveBetween(1, PaginationSpecification.MaxPageSize)
            .WithMessage(localizer["Validation.PageSize", PaginationSpecification.MaxPageSize]);
    }
}
