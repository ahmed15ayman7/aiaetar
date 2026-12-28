using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AssessmentService.Dtos;

namespace Aiaetar.Services.Services.AssessmentService;

public static class AssessmentMappings
{
    public static AssessmentScoreDto ToDto(this AssessmentScore score) => new()
    {
        Total = AssessmentCatalog.Items.Count,
        Met = score.Met,
        Partial = score.Partial,
        Unmet = score.Unmet,
        NotApplicable = score.NotApplicable,
        Unreviewed = score.Unreviewed,
        CriticalOpen = score.CriticalOpen,
        Verdict = score.Verdict.ToString(),
        Gates = score.Gates.Select(g => g.ToString()).ToList(),
    };

    public static AssessmentProfileDto ToProfileDto(this FacilityAssessment assessment) => new()
    {
        Id = assessment.Id,
        Number = assessment.Number,
        FacilityId = assessment.FacilityId,
        FacilityName = FacilityName(assessment.Facility),
        LeadAuditor = assessment.LeadAuditor,
        AuditDate = assessment.AuditDate,
        Status = assessment.Status.ToString(),
        Score = AssessmentScoring.Calculate(assessment.Items).ToDto(),
    };

    public static AssessmentDetailsDto ToDetailsDto(this FacilityAssessment assessment, Guid callerId, IReadOnlyDictionary<Guid, string> names, DateOnly today)
    {
        var answers = assessment.Items.ToDictionary(i => i.Position);
        var plan = assessment.Plan.ToDictionary(p => p.Position);
        string? Name(Guid? id) => id is { } value ? names.GetValueOrDefault(value) : null;

        return new AssessmentDetailsDto
        {
            Id = assessment.Id,
            Number = assessment.Number,
            FacilityId = assessment.FacilityId,
            FacilityName = FacilityName(assessment.Facility),
            LeadAuditor = assessment.LeadAuditor,
            AuditDate = assessment.AuditDate,
            Status = assessment.Status.ToString(),
            Score = AssessmentScoring.Calculate(assessment.Items).ToDto(),
            Type = assessment.Type.ToString(),
            Stage = assessment.Stage.ToString(),
            Revision = assessment.Revision,
            Owner = assessment.Owner,
            Operator = assessment.Operator,
            FacilitiesManager = assessment.FacilitiesManager,
            Conclusion = assessment.Conclusion,
            ReturnReason = assessment.ReturnReason,
            Standards = AssessmentCatalog.Standards.Select(s => new AssessmentStandardDto
            {
                Code = s.Code,
                Name = LocalizedText.Pick(s.Name, s.NameAr),
                Applies = assessment.Standards.Contains(s.Code),
            }).ToList(),
            Areas = AssessmentCatalog.Areas.Select(a => new AssessmentAreaDto
            {
                Code = a.Code,
                Name = LocalizedText.Pick(a.Name, a.NameAr),
                ExcludedReason = assessment.ExcludedAreas.GetValueOrDefault(a.Code),
            }).ToList(),
            Groups = AssessmentCatalog.Groups.Select((group, index) => new AssessmentGroupDto
            {
                Name = LocalizedText.Pick(group.Name, group.NameAr),
                Items = AssessmentCatalog.Items.Where(i => i.Group == index).Select(i =>
                {
                    var answer = answers.GetValueOrDefault(i.Position);
                    var party = AssessmentCatalog.PartyName(i.Party);
                    return new AssessmentItemDto
                    {
                        Position = i.Position,
                        Text = LocalizedText.Pick(i.Text, i.TextAr),
                        Party = LocalizedText.Pick(party.Name, party.NameAr),
                        Critical = i.Critical,
                        Result = answer?.Result?.ToString(),
                        Note = answer?.Note,
                        EvidenceFileId = answer?.EvidenceFileId,
                    };
                }).ToList(),
            }).ToList(),
            GateNames = AssessmentCatalog.Gates.Select(g => LocalizedText.Pick(g.Name, g.NameAr)).ToList(),
            Plan = AssessmentCatalog.PlanActions.Select(a => new AssessmentPlanRowDto
            {
                Position = a.Position,
                Action = LocalizedText.Pick(a.Text, a.TextAr),
                Critical = a.Critical,
                Responsible = plan.GetValueOrDefault(a.Position)?.Responsible ?? LocalizedText.Pick(a.Responsible, a.ResponsibleAr),
                DueOn = plan.GetValueOrDefault(a.Position)?.DueOn,
            }).ToList(),
            FollowUps = assessment.FollowUps.OrderBy(f => f.DueOn).Select(f => new FollowUpDto
            {
                Id = f.Id,
                Kind = f.Kind.ToString(),
                DueOn = f.DueOn,
                Note = f.Note,
                DoneAt = f.DoneAt,
            }).ToList(),
            Findings = assessment.Findings.OrderBy(f => f.CreatedAt).Select(f => f.ToDto(callerId, today)).ToList(),
            Signatures =
            [
                new() { Role = "LeadAuditor", Name = Name(assessment.SubmittedById), At = assessment.SubmittedAt },
                new() { Role = "QualityControl", Name = Name(assessment.ReviewedById), At = assessment.ReviewedAt },
                new() { Role = "ExecutiveDirector", Name = Name(assessment.ApprovedById), At = assessment.ApprovedAt },
            ],
            CallerIsAuditor = assessment.IsAuditor(callerId),
            MeasurementNumber = assessment.Measurement?.Number,
        };
    }

    public static FindingDto ToDto(this QualityFinding finding, Guid callerId, DateOnly today)
    {
        var item = finding.ItemPosition is { } position ? AssessmentCatalog.Items[position - 1] : null;
        return new FindingDto
        {
            Id = finding.Id,
            Number = finding.Number,
            FacilityId = finding.FacilityId,
            FacilityName = FacilityName(finding.Facility),
            AssessmentId = finding.AssessmentId,
            AssessmentNumber = finding.Assessment?.Number,
            ItemPosition = finding.ItemPosition,
            ItemText = item is null ? null : LocalizedText.Pick(item.Text, item.TextAr),
            Class = finding.Class.ToString(),
            Status = finding.Status.ToString(),
            Requirement = finding.Requirement,
            Evidence = finding.Evidence,
            Responsible = finding.Responsible,
            DueOn = finding.DueOn,
            Department = finding.Department is { } department ? LocalizedText.Pick(department.Name, department.NameAr) : null,
            Overdue = finding.Status != FindingStatus.Closed && finding.DueOn < today,
            Resolution = finding.Resolution,
            ResolutionFileId = finding.ResolutionFileId,
            ResolvedAt = finding.ResolvedAt,
            VerificationNote = finding.VerificationNote,
            ClosedAt = finding.ClosedAt,
            CreatedAt = finding.CreatedAt,
            ResolvedByCaller = finding.ResolvedById == callerId,
        };
    }

    // Whoever opened or submitted the assessment is its auditor: neither quality control nor the final approval is theirs.
    public static bool IsAuditor(this FacilityAssessment assessment, Guid userId) =>
        assessment.CreatedById == userId || assessment.SubmittedById == userId;

    public static string FacilityName(Facility? facility) => LocalizedText.Pick(facility?.Name ?? string.Empty, facility?.NameAr);
}
