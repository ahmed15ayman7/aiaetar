namespace Aiaetar.Services.Services.ManualService.Dtos;

// What the facility's page shows: the manual answering now, and a newer upload still being read (or that failed).
public class FacilityManualsDto
{
    public ManualDto? Current { get; set; }
    public ManualDto? Incoming { get; set; }
}

public class ManualDto
{
    public Guid Id { get; set; }
    public Guid FileId { get; set; }
    public required string FileName { get; set; }
    public required string Status { get; set; }
    public string? Failure { get; set; }
    public int PageCount { get; set; }
    public int PagesRead { get; set; }

    // Pages the assistant cannot answer from.
    public List<int> UnreadablePages { get; set; } = [];
    public DateTime CreatedAt { get; set; }
}

public class ManualPageDto
{
    public int Number { get; set; }
    public required string Text { get; set; }
}

public class ManualReplyDto
{
    public required string Reply { get; set; }

    // Empty when nothing in the manual backs the reply.
    public List<ManualSourceDto> Sources { get; set; } = [];
}

public class ManualSourceDto
{
    public int Page { get; set; }

    // The passage exactly as the page has it; null when the model's quote is not on the page word for word.
    public string? Quote { get; set; }
}
