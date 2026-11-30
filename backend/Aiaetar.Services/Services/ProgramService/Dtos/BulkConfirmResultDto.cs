namespace Aiaetar.Services.Services.ProgramService.Dtos;

// The summary shown before confirming, and the per-item result after (scope: "النتيجة بتظهر لكل عنصر").
public class BulkConfirmResultDto
{
    public int ConfirmedCount { get; set; }
    public int SkippedCount { get; set; }
    public decimal TotalAmount { get; set; }
    public int AmountDiffersCount { get; set; }
    public required IReadOnlyList<BulkConfirmItemDto> Items { get; set; }
}
