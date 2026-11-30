namespace Aiaetar.Data.Entities;

// A unit of a program, in order. The integration point with the LMS later.
public class ProgramModule
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid ProgramId { get; set; }
    public int Order { get; set; }
    public required string Title { get; set; }
    public string? TitleAr { get; set; }
    public int Hours { get; set; }
    public string? Objectives { get; set; }
    public string? ObjectivesAr { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public TrainingProgram? Program { get; set; }
}
