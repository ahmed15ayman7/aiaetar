using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.ExpenseSpecifications;

// The expenses register is an institute record under payments.confirm: no owner parameter.
// Status is derived, so "Paid" and "Scheduled" become date predicates rather than a column.
public class ExpenseWithSpecs : BaseSpecification<Expense>
{
    public ExpenseWithSpecs(ExpenseFilter filter, PaginationSpecification paging, DateTime today)
        : base(BuildPredicate(filter, today))
    {
        ApplyOrderByDescending(x => x.DueAt);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    // For counting with the same filter (no paging).
    public ExpenseWithSpecs(ExpenseFilter filter, DateTime today)
        : base(BuildPredicate(filter, today))
    {
    }

    private static Expression<Func<Expense, bool>> BuildPredicate(ExpenseFilter f, DateTime today) =>
        x => (f.Category == null || x.Category == f.Category)
            && (f.From == null || x.DueAt >= f.From)
            && (f.To == null || x.DueAt < f.To)
            && (f.Status == null
                || (f.Status == "Paid" && x.PaidAt != null)
                || (f.Status == "Overdue" && x.PaidAt == null && x.DueAt < today)
                || (f.Status == "Scheduled" && x.PaidAt == null && x.DueAt >= today));
}

public sealed record ExpenseFilter(string? Status, ExpenseCategory? Category, DateTime? From, DateTime? To);
