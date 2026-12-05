using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Services.ExpenseService.Dtos;

// One row of the expenses register. Status is worked out from the dates, never stored:
// Paid when PaidAt is set, Overdue when the due date has passed unpaid, Scheduled otherwise.
public class ExpenseProfileDto
{
    public Guid Id { get; set; }
    public required string Reference { get; set; }
    public required string Category { get; set; }
    public required string Description { get; set; }
    public decimal Amount { get; set; }
    public DateTime DueAt { get; set; }
    public DateTime? PaidAt { get; set; }
    public required string Status { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class ExpenseQueryDto
{
    // Paid, Scheduled, Overdue — the same three the screen shows.
    public string? Status { get; set; }
    public ExpenseCategory? Category { get; set; }
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}

public class CreateExpenseDto
{
    public ExpenseCategory Category { get; set; }
    public required string Description { get; set; }
    public decimal Amount { get; set; }

    // The day it falls due. The reference number is taken from this date's year.
    public DateOnly DueAt { get; set; }
}

public class MarkExpensePaidDto
{
    // Defaults to now when the caller does not say.
    public DateOnly? PaidAt { get; set; }
}
