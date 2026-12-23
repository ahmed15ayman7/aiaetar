namespace Aiaetar.Services.Services.TrainerService.Dtos;

// A trainer in the dashboard's list, with everything the form edits.
public class TrainerProfileDto
{
    public Guid Id { get; set; }
    public required string FullName { get; set; }
    public string? FullNameAr { get; set; }
    public string? Title { get; set; }
    public string? TitleAr { get; set; }
    public string? Bio { get; set; }
    public string? BioAr { get; set; }
    public Guid? PhotoFileId { get; set; }
    public string? PhotoUrl { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsPublished { get; set; }
    public DateTime UpdatedAt { get; set; }
}

// A trainer as the public site shows them. No id numbers, no contact details: this is the published copy.
public class PublicTrainerDto
{
    public Guid Id { get; set; }
    public required string FullName { get; set; }
    public string? FullNameAr { get; set; }
    public string? Title { get; set; }
    public string? TitleAr { get; set; }
    public string? Bio { get; set; }
    public string? BioAr { get; set; }
    public string? PhotoUrl { get; set; }
}

public class TrainerQueryDto
{
    public bool? IsPublished { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}

public class SaveTrainerProfileDto
{
    public string FullName { get; set; } = string.Empty;
    public string? FullNameAr { get; set; }
    public string? Title { get; set; }
    public string? TitleAr { get; set; }
    public string? Bio { get; set; }
    public string? BioAr { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsPublished { get; set; }
}

public class PublishTrainerProfileDto
{
    public bool IsPublished { get; set; }
}
