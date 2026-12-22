using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Services.AssessmentService;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

public class MeasurementScoringTests
{
    private static int Of(string code) => MeasurementCatalog.Questions.Single(q => q.Code == code).Position;
    private static int First(MeasurementPriority priority) => MeasurementCatalog.Questions.First(q => q.Priority == priority).Position;

    private static MeasurementScore Score(params MeasurementAnswer[] others) =>
        MeasurementScoring.Calculate(MeasurementCatalog.Questions
            .Select(q => others.FirstOrDefault(o => o.Position == q.Position) ?? new MeasurementAnswer { Position = q.Position, Result = ItemResult.Met }));

    [Fact]
    public void The_form_has_57_questions_in_order_as_the_document_counts_them()
    {
        MeasurementCatalog.Questions.Select(q => q.Position).Should().Equal(Enumerable.Range(1, 57));
        MeasurementCatalog.Questions.Select(q => q.Code).Should().OnlyHaveUniqueItems();
        MeasurementCatalog.Parties.Select(p => MeasurementCatalog.Questions.Count(q => q.Party == p)).Should().Equal(12, 18, 19, 8);
        MeasurementCatalog.Parties.Select(p => MeasurementCatalog.Questions.Count(q => q.Party == p && q.Priority == MeasurementPriority.Critical)).Should().Equal(5, 3, 7, 4);
        MeasurementCatalog.Questions.Should().OnlyContain(q => q.Gate >= 1 && q.Gate <= 7 && q.Text != q.TextAr && q.Evidence != q.EvidenceAr);
    }

    [Theory]
    [InlineData(ItemResult.Partial)]
    [InlineData(ItemResult.Unmet)]
    public void An_open_critical_question_stops_operation_its_gate_and_its_party(ItemResult result)
    {
        var question = MeasurementCatalog.Questions[Of("OWN-03") - 1];
        var score = Score(new MeasurementAnswer { Position = question.Position, Result = result, Responsible = "Consultant", DueOn = new DateOnly(2027, 1, 1) });

        score.Verdict.Should().Be(MeasurementVerdict.NotAllowed);
        score.Gates.Select((g, i) => (g, i)).Where(x => x.g == GateState.Blocked).Select(x => x.i + 1).Should().Equal(question.Gate);
        score.Parties.Select(p => p.Decision).Should().Equal(PartyDecision.NoGo, PartyDecision.Go, PartyDecision.Go, PartyDecision.Go);
    }

    [Fact]
    public void An_open_high_question_allows_conditional_operation_only_with_a_person_and_a_date()
    {
        var position = First(MeasurementPriority.High);

        Score(new MeasurementAnswer { Position = position, Result = ItemResult.Partial, Responsible = "Owner" }).Verdict.Should().Be(MeasurementVerdict.PlanMissing);
        Score(new MeasurementAnswer { Position = position, Result = ItemResult.Partial, Responsible = "Owner", DueOn = new DateOnly(2027, 1, 1) }).Verdict.Should().Be(MeasurementVerdict.Conditional);
    }

    [Fact]
    public void An_open_normal_question_holds_nothing_back() =>
        Score(new MeasurementAnswer { Position = First(MeasurementPriority.Normal), Result = ItemResult.Unmet }).Verdict.Should().Be(MeasurementVerdict.Allowed);

    [Fact]
    public void Not_applicable_leaves_the_percentage_and_an_unanswered_critical_question_leaves_the_party_waiting()
    {
        var score = Score(
            new MeasurementAnswer { Position = Of("OWN-01"), Result = ItemResult.NotApplicable },
            new MeasurementAnswer { Position = Of("FMC-04"), Result = null, EvidenceReference = "Sent, not judged" });

        score.Verdict.Should().Be(MeasurementVerdict.Incomplete);
        score.Parties[0].Percent.Should().Be(100);
        score.Parties[2].Decision.Should().Be(PartyDecision.Pending);
    }
}
