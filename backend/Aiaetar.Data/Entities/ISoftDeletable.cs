namespace Aiaetar.Data.Entities;

// A record that goes to the recycle bin when deleted: DeletedAt is set and a global query filter hides it until the
// CEO restores it or deletes it for good.
public interface ISoftDeletable
{
    Guid Id { get; }
    DateTime? DeletedAt { get; set; }
}
