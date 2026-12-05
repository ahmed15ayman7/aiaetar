using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Data.Entities;

// The last badge number used per standard per year. Incremented atomically in the database
// (IUnitOfWork.NextBadgeSerialAsync), so two approvals at once never share a number.
public class BadgeSerialCounter
{
    [MaxLength(16)]
    public required string Standard { get; set; }
    public int Year { get; set; }
    public int LastValue { get; set; }
}
