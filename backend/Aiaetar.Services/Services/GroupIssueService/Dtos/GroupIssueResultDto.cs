namespace Aiaetar.Services.Services.GroupIssueService.Dtos;

public class GroupIssueResultDto
{
    public Guid? ProgramId { get; set; }
    public bool ProgramCreated { get; set; }
    public int Issued { get; set; }
    public int Failed { get; set; }
    public List<GroupIssueItemDto> Items { get; set; } = [];
}

public class GroupIssueItemDto
{
    public Guid PersonId { get; set; }
    public Guid? CertificateId { get; set; }
    public string? ErrorCode { get; set; }
    public string? Message { get; set; }
}
