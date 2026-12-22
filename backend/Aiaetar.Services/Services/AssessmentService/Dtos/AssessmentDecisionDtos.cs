namespace Aiaetar.Services.Services.AssessmentService.Dtos;

public class ApproveAssessmentDto
{
    public required string TwoFactorCode { get; set; }
}

public class ReturnAssessmentDto
{
    public required string Reason { get; set; }
}

public class CreateFollowUpDto
{
    // RegisterUpdate, FieldVisit, ReadinessMeeting or AnnualReview.
    public required string Kind { get; set; }
    public DateOnly DueOn { get; set; }
    public string? Note { get; set; }
}
