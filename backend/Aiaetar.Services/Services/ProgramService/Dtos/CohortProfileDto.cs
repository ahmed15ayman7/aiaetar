namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class CohortProfileDto
{
    public Guid Id { get; set; }
    public required string Code { get; set; }
    public Guid ProgramId { get; set; }
    public required string ProgramCode { get; set; }
    public required string ProgramTitle { get; set; }
    public required string Type { get; set; }
    public required string Status { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string? Location { get; set; }
    public decimal Fee { get; set; }
    public int? Capacity { get; set; }
    public int EnrolledCount { get; set; }
    public Guid? FacilityId { get; set; }
    public string? FacilityName { get; set; }
    public bool ContractPaid { get; set; }
    public decimal? ContractAmount { get; set; }
    public string? ContractReceiptRef { get; set; }
    public Guid? ContractReceiptFileId { get; set; }
    public DateTime? ContractReceiptAt { get; set; }
}
