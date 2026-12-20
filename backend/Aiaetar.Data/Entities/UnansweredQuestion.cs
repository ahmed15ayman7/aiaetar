namespace Aiaetar.Data.Entities;

// A question the public assistant could not answer from the knowledge base, kept so staff can add the answer.
// The same question asked again (Key) only bumps Count and LastAskedAt. Long digit runs are masked before storing.
public class UnansweredQuestion
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public required string Question { get; set; }
    public required string Key { get; set; }
    public int Count { get; set; } = 1;
    public DateTime FirstAskedAt { get; set; }
    public DateTime LastAskedAt { get; set; }
}
