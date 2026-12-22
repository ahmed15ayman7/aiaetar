using Aiaetar.Data.Entities;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AssessmentService.Dtos;

namespace Aiaetar.Services.Services.AssessmentService;

public static class MeasurementMappings
{
    public static MeasurementDto ToDto(this ReadinessMeasurement measurement, string? closedBy)
    {
        var answers = measurement.Answers.ToDictionary(a => a.Position);
        return new MeasurementDto
        {
            AssessmentId = measurement.AssessmentId,
            AssessmentNumber = measurement.Assessment?.Number ?? string.Empty,
            FacilityName = AssessmentMappings.FacilityName(measurement.Assessment?.Facility),
            Number = measurement.Number,
            Revision = measurement.Revision,
            ClosedAt = measurement.ClosedAt,
            ClosedBy = closedBy,
            Score = MeasurementScoring.Calculate(measurement.Answers).ToDto(),
            GateNames = AssessmentCatalog.Gates.Select(g => LocalizedText.Pick(g.Name, g.NameAr)).ToList(),
            Parties = MeasurementCatalog.Parties.Select(party =>
            {
                var name = AssessmentCatalog.PartyName(party);
                return new MeasurementPartyDto
                {
                    Party = party.ToString(),
                    Name = LocalizedText.Pick(name.Name, name.NameAr),
                    Company = measurement.CompanyOf(party),
                    SignedCopyFileId = party switch
                    {
                        AssessmentCatalog.Party.Owner => measurement.OwnerCopyFileId,
                        AssessmentCatalog.Party.Operator => measurement.OperatorCopyFileId,
                        AssessmentCatalog.Party.Facilities => measurement.FacilitiesCopyFileId,
                        _ => null,
                    },
                    Questions = MeasurementCatalog.Questions.Where(q => q.Party == party).Select(q => q.ToDto(answers.GetValueOrDefault(q.Position))).ToList(),
                };
            }).ToList(),
        };
    }

    public static string? CompanyOf(this ReadinessMeasurement measurement, AssessmentCatalog.Party party) => party switch
    {
        AssessmentCatalog.Party.Owner => measurement.Assessment?.Owner,
        AssessmentCatalog.Party.Operator => measurement.Assessment?.Operator,
        AssessmentCatalog.Party.Facilities => measurement.Assessment?.FacilitiesManager,
        _ => null,
    };

    private static MeasurementQuestionDto ToDto(this MeasurementCatalog.Question question, MeasurementAnswer? answer) => new()
    {
        Position = question.Position,
        Code = question.Code,
        Text = LocalizedText.Pick(question.Text, question.TextAr),
        RequiredEvidence = LocalizedText.Pick(question.Evidence, question.EvidenceAr),
        Gate = question.Gate,
        Priority = question.Priority.ToString(),
        EvidenceReference = answer?.EvidenceReference,
        EvidenceFileId = answer?.EvidenceFileId,
        Result = answer?.Result?.ToString(),
        Note = answer?.Note,
        Responsible = answer?.Responsible,
        DueOn = answer?.DueOn,
    };

    private static MeasurementScoreDto ToDto(this MeasurementScore score) => new()
    {
        Total = MeasurementCatalog.Questions.Count,
        Met = score.Met,
        Partial = score.Partial,
        Unmet = score.Unmet,
        NotApplicable = score.NotApplicable,
        Unanswered = score.Unanswered,
        CriticalOpen = score.CriticalOpen,
        HighWithoutPlan = score.HighWithoutPlan,
        Verdict = score.Verdict.ToString(),
        Gates = score.Gates.Select(g => g.ToString()).ToList(),
        Parties = score.Parties.Select(p => new PartyScoreDto
        {
            Total = p.Total,
            Critical = p.Critical,
            Answered = p.Answered,
            Met = p.Met,
            CriticalOpen = p.CriticalOpen,
            Percent = p.Percent,
            Decision = p.Decision.ToString(),
        }).ToList(),
    };
}
