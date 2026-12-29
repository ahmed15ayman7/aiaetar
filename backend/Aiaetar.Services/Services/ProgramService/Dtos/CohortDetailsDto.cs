namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class CohortDetailsDto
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

    // Raw pairs for the edit screen.
    public string? Location { get; set; }
    public string? LocationAr { get; set; }
    public string? FacilityName { get; set; }
    public string? FacilityNameAr { get; set; }

    public int? Capacity { get; set; }
    public decimal? FeeOverride { get; set; }
    public decimal EffectiveFee { get; set; }
    public int EnrolledCount { get; set; }
    public Guid? FacilityId { get; set; }

    // The transfer the facility sent from its portal, waiting to be confirmed or sent back.
    public string? ContractReceiptRef { get; set; }
    public Guid? ContractReceiptFileId { get; set; }
    public DateTime? ContractReceiptAt { get; set; }
    public string? ContractReceiptRejection { get; set; }
    public decimal? ContractAmount { get; set; }
    public bool ContractPaid { get; set; }
    public string? ContractPaymentRef { get; set; }
    public DateTime? ContractPaymentConfirmedAt { get; set; }
    public required IReadOnlyList<CohortTrainerDto> Trainers { get; set; }
}
