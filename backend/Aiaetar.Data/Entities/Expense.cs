using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// What the institute spends, and whether it has been paid. The status shown on the screen is worked out from these
// two dates rather than stored, so "overdue" cannot go stale in a row nobody has touched.
public class Expense : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    // "EXP-2026-00118": the year of the expense and a running number within it. Unique.
    [MaxLength(32)]
    public required string Reference { get; set; }

    public ExpenseCategory Category { get; set; }

    [MaxLength(500)]
    public required string Description { get; set; }

    public decimal Amount { get; set; }

    // The day it was due. Set for every expense, paid or not.
    public DateTime DueAt { get; set; }

    // Null until the money has actually left.
    public DateTime? PaidAt { get; set; }

    public Guid? CreatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ConcurrencyCheck]
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    public DateTime? DeletedAt { get; set; }
}

// The running number behind Expense.Reference, per year, so two clerks cannot take the same one.
public class ExpenseSerialCounter
{
    public int Year { get; set; }
    public int LastValue { get; set; }
}
