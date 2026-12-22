using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Services.AssessmentService;

public enum MeasurementVerdict
{
    Incomplete,
    NotAllowed,
    PlanMissing,
    Conditional,
    Allowed,
}

public enum PartyDecision
{
    Pending,
    NoGo,
    Go,
}

public sealed record PartyScore(AssessmentCatalog.Party Party, int Total, int Critical, int Answered, int Met, int CriticalOpen, int Percent, PartyDecision Decision);

public sealed record MeasurementScore(
    int Met, int Partial, int Unmet, int NotApplicable, int Unanswered, int CriticalOpen, int HighWithoutPlan,
    MeasurementVerdict Verdict, IReadOnlyList<GateState> Gates, IReadOnlyList<PartyScore> Parties);

// The form's decision rule. An open critical question blocks operation whatever the percentage; an open "high" one
// allows conditional operation once somebody is responsible for it by a date; an open "normal" one goes to the
// improvement plan and holds nothing back.
public static class MeasurementScoring
{
    public static MeasurementScore Calculate(IEnumerable<MeasurementAnswer> answers)
    {
        var stored = answers.ToDictionary(a => a.Position);
        var rows = MeasurementCatalog.Questions.Select(q => new Row(q, stored.GetValueOrDefault(q.Position))).ToList();
        int Count(ItemResult? result) => rows.Count(r => r.Result == result);

        var criticalOpen = rows.Count(r => r.Blocks);
        var highOpen = rows.Where(r => r.IsOpen && r.Question.Priority == MeasurementPriority.High).ToList();
        var withoutPlan = highOpen.Count(r => !HasPlan(r.Answer!));
        var unanswered = Count(null);
        var verdict = criticalOpen > 0 ? MeasurementVerdict.NotAllowed
            : unanswered > 0 ? MeasurementVerdict.Incomplete
            : withoutPlan > 0 ? MeasurementVerdict.PlanMissing
            : highOpen.Count > 0 ? MeasurementVerdict.Conditional
            : MeasurementVerdict.Allowed;

        return new MeasurementScore(Count(ItemResult.Met), Count(ItemResult.Partial), Count(ItemResult.Unmet), Count(ItemResult.NotApplicable),
            unanswered, criticalOpen, withoutPlan, verdict,
            AssessmentCatalog.Gates.Select(g => Gate(rows.Where(r => r.Question.Gate == g.Number).ToList())).ToList(),
            MeasurementCatalog.Parties.Select(p => Party(p, rows.Where(r => r.Question.Party == p).ToList())).ToList());
    }

    public static bool HasPlan(MeasurementAnswer answer) => answer.Responsible is not null && answer.DueOn is not null;

    private static GateState Gate(List<Row> rows) =>
        rows.Any(r => r.Blocks) ? GateState.Blocked
        : rows.All(r => r.Result is ItemResult.Met or ItemResult.NotApplicable) ? GateState.Passed
        : rows.All(r => r.Result is null) ? GateState.NotStarted
        : GateState.InProgress;

    private static PartyScore Party(AssessmentCatalog.Party party, List<Row> rows)
    {
        var critical = rows.Where(r => r.Question.Priority == MeasurementPriority.Critical).ToList();
        var open = critical.Count(r => r.Blocks);
        var met = rows.Count(r => r.Result == ItemResult.Met);
        var applicable = rows.Count(r => r.Result != ItemResult.NotApplicable);
        return new PartyScore(party, rows.Count, critical.Count, rows.Count(r => r.Result is not null), met, open,
            applicable == 0 ? 100 : (int)Math.Round(100.0 * met / applicable, MidpointRounding.AwayFromZero),
            open > 0 ? PartyDecision.NoGo : critical.Any(r => r.Result is null) ? PartyDecision.Pending : PartyDecision.Go);
    }

    private sealed record Row(MeasurementCatalog.Question Question, MeasurementAnswer? Answer)
    {
        public ItemResult? Result => Answer?.Result;
        public bool IsOpen => Result is ItemResult.Partial or ItemResult.Unmet;
        public bool Blocks => IsOpen && Question.Priority == MeasurementPriority.Critical;
    }
}
