using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// A program's public registration page and its form. The title, hours, fee and modules come from the program itself;
// this holds only what the program does not know.
public class RegistrationPage
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public Guid ProgramId { get; set; }
    public TrainingProgram? Program { get; set; }

    // The address, aiaetar.com/register/{slug}. It is printed in QR codes.
    public required string Slug { get; set; }
    public bool IsOpen { get; set; }

    // Shown instead of the program's list fee, which is a number in EGP, e.g. "350 دولار".
    public string? FeeTextAr { get; set; }
    public string? FeeText { get; set; }

    // What the trainee receives, one point per line.
    public string? ReceivesAr { get; set; }
    public string? Receives { get; set; }

    // Asked after the three fixed fields (name, email, phone), in this order.
    public List<RegistrationQuestion> Questions { get; set; } = [];

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class RegistrationQuestion
{
    // Kept across edits, so an answer still belongs to its question after a rewording.
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public string LabelAr { get; set; } = string.Empty;
    public string? Label { get; set; }
    public RegistrationQuestionType Type { get; set; }
    public bool Required { get; set; }
    public List<string> Options { get; set; } = [];
}
