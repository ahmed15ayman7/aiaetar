using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// Someone's request to join a program, sent from its registration page. Not an enrollment: that needs a person on
// record and a cohort, which staff arrange after accepting.
public class Registration
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public Guid PageId { get; set; }
    public RegistrationPage? Page { get; set; }

    public required string Name { get; set; }

    // Stored in lower case, like the contact messages.
    public required string Email { get; set; }
    public required string Phone { get; set; }

    public List<RegistrationAnswer> Answers { get; set; } = [];
    public RegistrationStatus Status { get; set; } = RegistrationStatus.New;

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

// The question's words are kept with the answer: the form may change after someone answered it.
public class RegistrationAnswer
{
    public Guid QuestionId { get; set; }
    public string Question { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
}
