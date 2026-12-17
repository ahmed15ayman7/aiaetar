namespace Aiaetar.Data.Enums;

// The buckets the institute files its operating expenses under. Other is for the one-off that fits none of them,
// so a new category is a code change rather than a typo in a free-text field.
public enum ExpenseCategory
{
    Venue,
    Printing,
    Marketing,
    Hosting,
    Salaries,
    Equipment,
    Other,
}
