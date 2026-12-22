using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Services.AssessmentService;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

public class AssessmentScoringTests
{
    private static readonly int Critical = AssessmentCatalog.Items.First(i => i.Critical && i.Group == 4).Position;
    private static readonly int Ordinary = AssessmentCatalog.Items.First(i => !i.Critical && i.Group == 0).Position;

    private static AssessmentScore Score(params (int Position, ItemResult? Result)[] others) =>
        AssessmentScoring.Calculate(AssessmentCatalog.Items.Select(i => new AssessmentItem
        {
            Position = i.Position,
            Result = others.Any(o => o.Position == i.Position) ? others.First(o => o.Position == i.Position).Result : ItemResult.Met,
        }));

    [Fact]
    public void The_form_has_78_items_in_order_and_no_group_counts_in_two_gates()
    {
        AssessmentCatalog.Items.Select(i => i.Position).Should().Equal(Enumerable.Range(1, 78));
        AssessmentCatalog.Gates.SelectMany(g => g.Groups).Should().OnlyHaveUniqueItems().And.OnlyContain(g => g < AssessmentCatalog.Groups.Count);
        AssessmentCatalog.Items.Should().OnlyContain(i => i.Text != i.TextAr && i.Text.Length > 0 && i.TextAr.Length > 0);
    }

    [Fact]
    public void Everything_met_or_not_applicable_is_ready()
    {
        var score = Score((Ordinary, ItemResult.NotApplicable));

        score.Verdict.Should().Be(AssessmentVerdict.Ready);
        score.Gates.Should().OnlyContain(g => g == GateState.Passed);
    }

    [Theory]
    [InlineData(ItemResult.Partial)]
    [InlineData(ItemResult.Unmet)]
    public void A_critical_shortfall_blocks_its_gate_the_final_gate_and_any_recommendation(ItemResult result)
    {
        var score = Score((Critical, result));

        score.Verdict.Should().Be(AssessmentVerdict.NotReady);
        score.CriticalOpen.Should().Be(1);
        score.Gates.Select((g, i) => (g, i)).Where(x => x.g == GateState.Blocked).Select(x => x.i + 1).Should().Equal(2, 7);
    }

    [Fact]
    public void A_critical_shortfall_wins_over_items_not_reviewed_yet() =>
        Score((Critical, ItemResult.Unmet), (Ordinary, null)).Verdict.Should().Be(AssessmentVerdict.NotReady);

    [Fact]
    public void An_ordinary_shortfall_allows_conditional_operation_only_once_everything_is_reviewed()
    {
        Score((Ordinary, ItemResult.Unmet)).Verdict.Should().Be(AssessmentVerdict.Conditional);
        Score((Ordinary, ItemResult.Unmet), (Ordinary + 1, null)).Verdict.Should().Be(AssessmentVerdict.Incomplete);
    }

    [Fact]
    public void An_untouched_form_has_no_gate_started()
    {
        var score = AssessmentScoring.Calculate([]);

        score.Unreviewed.Should().Be(78);
        score.Gates.Should().OnlyContain(g => g == GateState.NotStarted);
    }
}
