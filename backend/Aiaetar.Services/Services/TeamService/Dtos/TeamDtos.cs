namespace Aiaetar.Services.Services.TeamService.Dtos;

// An entry in the dashboard's leadership list, with everything the form edits.
public class TeamMemberDto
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

// An entry as the public about page shows it. The photo is optional: not everyone on this block has one.
public class PublicTeamMemberDto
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

public class TeamQueryDto
{
    public bool? IsPublished { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}

public class SaveTeamMemberDto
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

public class PublishTeamMemberDto
{
    public bool IsPublished { get; set; }
}
