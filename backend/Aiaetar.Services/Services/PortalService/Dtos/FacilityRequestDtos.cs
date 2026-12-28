namespace Aiaetar.Services.Services.PortalService.Dtos;

public class FacilityRequestDto
{
    public Guid Id { get; set; }
    public required string Number { get; set; }
    public Guid FacilityId { get; set; }
    public required string FacilityName { get; set; }
    public required string Kind { get; set; }
    public required string Status { get; set; }
    public required string Title { get; set; }
    public string? Details { get; set; }
    public string? Reply { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class CreateFacilityRequestDto
{
    public string Kind { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Details { get; set; }
}

public class FacilityRequestQueryDto
{
    public Guid? FacilityId { get; set; }
    public string? Status { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}

public class AnswerFacilityRequestDto
{
    public string Status { get; set; } = string.Empty;
    public string? Reply { get; set; }
}
