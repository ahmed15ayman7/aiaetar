namespace Aiaetar.Data.Entities;

public class CohortTrainer
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid CohortId { get; set; }

    // A person holding the Trainer role.
    public Guid PersonId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Cohort? Cohort { get; set; }
    public Person? Person { get; set; }
}
