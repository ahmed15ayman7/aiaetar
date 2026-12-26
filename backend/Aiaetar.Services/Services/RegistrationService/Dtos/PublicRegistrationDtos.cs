namespace Aiaetar.Services.Services.RegistrationService.Dtos;

// What the website draws, already in the request's language.
public class PublicRegistrationPageDto
{
    public string Slug { get; set; } = string.Empty;
    public bool IsOpen { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int? Hours { get; set; }

    // The page's own wording of the fee; without one, the program's list fee in EGP (0 = not given).
    public string? FeeText { get; set; }
    public decimal Fee { get; set; }
    public List<PublicRegistrationModuleDto> Modules { get; set; } = [];
    public List<string> Receives { get; set; } = [];
    public List<PublicRegistrationQuestionDto> Questions { get; set; } = [];
}

public class PublicRegistrationModuleDto
{
    public string Title { get; set; } = string.Empty;
    public string? Text { get; set; }
}

public class PublicRegistrationQuestionDto
{
    public Guid Id { get; set; }
    public string Label { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public bool Required { get; set; }
    public List<string> Options { get; set; } = [];
}

// Website is the hidden field a real visitor never fills. Answers are keyed by question id.
public class CreateRegistrationDto
{
    public string? Name { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public Dictionary<Guid, string?> Answers { get; set; } = [];
    public string? Website { get; set; }
}
