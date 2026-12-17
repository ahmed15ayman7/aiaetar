using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.WebAPI.Tests.Common;

using static Aiaetar.WebAPI.Tests.Integration.Controllers.CertificateLifecycleTests;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class ReportsTests
{
    private const string Summary = "/api/v1/reports/summary";

    [Fact]
    public async Task Every_figure_is_counted_from_rows_and_moves_when_a_certificate_is_issued()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var (status, before) = await client.SendAsync(HttpMethod.Get, Summary, token: ceo);

        status.Should().Be(HttpStatusCode.OK);
        var year = before["data"]!["year"]!.GetValue<int>();
        year.Should().Be(DateTime.UtcNow.Year);
        var monthsBefore = Months(before);
        monthsBefore.Should().HaveCount(12, "the chart always has twelve months");
        before["data"]!["issuedThisYear"]!.GetValue<int>().Should().Be(monthsBefore.Sum(), "the total is the chart's own rows, not a separate number");
        before["data"]!["verificationsThisYear"]!.GetValue<int>().Should().BeGreaterThan(0, "the seeded verification log is counted");
        before["data"]!["openVerificationReports"]!.GetValue<int>().Should().Be(1, "one of the two seeded reports is still New");

        var id = await SubmittedQualificationAsync(client, officer);
        var (approved, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/certificates/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);
        approved.Should().Be(HttpStatusCode.OK);
        var (_, after) = await client.SendAsync(HttpMethod.Get, Summary, token: ceo);
        var monthsAfter = Months(after);

        after["data"]!["issuedThisYear"]!.GetValue<int>().Should().Be(before["data"]!["issuedThisYear"]!.GetValue<int>() + 1);
        monthsAfter[DateTime.UtcNow.Month - 1].Should().Be(monthsBefore[DateTime.UtcNow.Month - 1] + 1, "the approval lands in this month's bucket");
        after["data"]!["issuedLastYear"]!.GetValue<int>().Should().Be(before["data"]!["issuedLastYear"]!.GetValue<int>(), "last year's figure does not move");
    }

    [Fact]
    public async Task A_year_with_nothing_in_the_registers_is_zero_not_a_guess()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (status, body) = await client.SendAsync(HttpMethod.Get, $"{Summary}?year=2021", token: ceo);

        status.Should().Be(HttpStatusCode.OK);
        body["data"]!["year"]!.GetValue<int>().Should().Be(2021);
        body["data"]!["issuedThisYear"]!.GetValue<int>().Should().Be(0);
        body["data"]!["issuedLastYear"]!.GetValue<int>().Should().Be(0);
        Months(body).Should().OnlyContain(n => n == 0);
        body["data"]!["verificationsThisYear"]!.GetValue<int>().Should().Be(0);
    }

    [Fact]
    public async Task A_role_without_reports_view_cannot_read_the_figures()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (it, _) = await client.LoginAsync("it@dev.aiaetar.local");

        var (status, body) = await client.SendAsync(HttpMethod.Get, Summary, token: it);

        status.Should().Be(HttpStatusCode.Forbidden);
        body.ErrorCode().Should().NotBeNullOrEmpty();
    }

    [Fact]
    public async Task A_year_outside_the_registers_is_refused()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (status, _) = await client.SendAsync(HttpMethod.Get, $"{Summary}?year=1999", token: ceo);

        status.Should().Be(HttpStatusCode.UnprocessableEntity);
    }

    private static int[] Months(JsonNode body) =>
        body["data"]!["issuedByMonthThisYear"]!.AsArray().Select(n => n!.GetValue<int>()).ToArray();
}
