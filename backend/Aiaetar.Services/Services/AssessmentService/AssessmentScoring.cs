using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Services.AssessmentService;

public enum GateState
{
    NotStarted,
    InProgress,
    Passed,
    Blocked,
}

public enum AssessmentVerdict
{
    Incomplete,
    NotReady,
    Conditional,
    Ready,
}

public sealed record AssessmentScore(
    int Met, int Partial, int Unmet, int NotApplicable, int Unreviewed, int CriticalOpen,
    AssessmentVerdict Verdict, IReadOnlyList<GateState> Gates);

// The report's decision rule: a critical item that is partly met or unmet blocks its gate and any recommendation to
// operate; conditional operation needs every item reviewed and only non-critical shortfalls left.
public static class AssessmentScoring
{
    public static AssessmentScore Calculate(IEnumerable<AssessmentItem> answers)
    {
        var results = answers.Where(a => a.Result is not null).ToDictionary(a => a.Position, a => a.Result!.Value);
        var rows = AssessmentCatalog.Items.Select(i => (Item: i, Result: results.TryGetValue(i.Position, out var r) ? r : (ItemResult?)null)).ToList();
        int Count(ItemResult? result) => rows.Count(r => r.Result == result);

        var gates = AssessmentCatalog.Gates
            .Select(g => State(rows.Where(r => g.Groups.Length == 0 ? r.Item.Critical : g.Groups.Contains(r.Item.Group)).ToList()))
            .ToList();
        var criticalOpen = rows.Count(Blocks);
        var unreviewed = Count(null);
        var verdict = criticalOpen > 0 ? AssessmentVerdict.NotReady
            : unreviewed > 0 ? AssessmentVerdict.Incomplete
            : Count(ItemResult.Partial) + Count(ItemResult.Unmet) > 0 ? AssessmentVerdict.Conditional
            : AssessmentVerdict.Ready;

        return new AssessmentScore(Count(ItemResult.Met), Count(ItemResult.Partial), Count(ItemResult.Unmet),
            Count(ItemResult.NotApplicable), unreviewed, criticalOpen, verdict, gates);
    }

    private static GateState State(List<(AssessmentCatalog.Item Item, ItemResult? Result)> rows) =>
        rows.Any(Blocks) ? GateState.Blocked
        : rows.All(r => r.Result is ItemResult.Met or ItemResult.NotApplicable) ? GateState.Passed
        : rows.All(r => r.Result is null) ? GateState.NotStarted
        : GateState.InProgress;

    private static bool Blocks((AssessmentCatalog.Item Item, ItemResult? Result) row) =>
        row.Item.Critical && row.Result is (ItemResult.Partial or ItemResult.Unmet);
}
