using System.Globalization;
using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.WebAPI.Tests.Common;

using static Aiaetar.WebAPI.Tests.Integration.Controllers.CertificateLifecycleTests;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class ExpensesAndLibraryTests
{
    private const string Expenses = "/api/v1/expenses";
    private const string Library = "/api/v1/library";

    [Fact]
    public async Task An_expense_takes_a_per_year_reference_and_its_status_comes_from_the_dates()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        // Every date here is worked out from today, because the status is a comparison with the day the row is read
        // on: a fixed "12-20" read Scheduled until 20 December and Overdue the next morning, which failed this test
        // on the calendar rather than on behaviour. The two dated rows sit on the 10th and the 20th of next month, so
        // they are always ahead of today and always inside one calendar year, which is what the counter counts in.
        var today = DateOnly.FromDateTime(DateTime.UtcNow.Date);
        var nextMonth = new DateOnly(today.Year, today.Month, 1).AddMonths(1);
        var firstDue = nextMonth.AddDays(9);
        var secondDue = nextMonth.AddDays(19);
        var pastDue = today.AddDays(-40);
        var year = firstDue.Year;
        static string Day(DateOnly date) => date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

        var (first, firstBody) = await client.SendAsync(HttpMethod.Post, Expenses,
            new { category = "Printing", description = "Certificate stock", amount = 4800, dueAt = Day(firstDue) }, ceo);
        var (second, secondBody) = await client.SendAsync(HttpMethod.Post, Expenses,
            new { category = "Hosting", description = "Platform servers", amount = 3200, dueAt = Day(secondDue) }, ceo);
        var (overdue, overdueBody) = await client.SendAsync(HttpMethod.Post, Expenses,
            new { category = "Venue", description = "Hall rent", amount = 12500, dueAt = Day(pastDue) }, ceo);

        first.Should().Be(HttpStatusCode.Created);
        firstBody["data"]!["reference"]!.GetValue<string>().Should().Be($"EXP-{year}-00001");
        secondBody["data"]!["reference"]!.GetValue<string>().Should().Be($"EXP-{year}-00002", "the counter is per year and never reused");
        firstBody["data"]!["status"]!.GetValue<string>().Should().Be("Scheduled", "a due date still ahead of today is scheduled");
        secondBody["data"]!["status"]!.GetValue<string>().Should().Be("Scheduled");
        overdueBody["data"]!["status"]!.GetValue<string>().Should().Be("Overdue", "an unpaid expense whose due date has passed is overdue without anyone touching it");
        second.Should().Be(HttpStatusCode.Created);

        var id = firstBody["data"]!["id"]!.GetValue<string>();
        var (paid, paidBody) = await client.SendAsync(HttpMethod.Post, $"{Expenses}/{id}/pay", new { paidAt = Day(today) }, ceo);
        paid.Should().Be(HttpStatusCode.OK);
        paidBody["data"]!["status"]!.GetValue<string>().Should().Be("Paid");
        paidBody["data"]!["paidAt"]!.GetValue<string>().Should().StartWith(Day(today));

        var (again, againBody) = await client.SendAsync(HttpMethod.Post, $"{Expenses}/{id}/pay", new { }, ceo);
        again.Should().Be(HttpStatusCode.Conflict);
        againBody.ErrorCode().Should().Be("Expenses.AlreadyPaid");

        var (_, scheduled) = await client.SendAsync(HttpMethod.Get, $"{Expenses}?status=Scheduled", token: ceo);
        var (_, overdueList) = await client.SendAsync(HttpMethod.Get, $"{Expenses}?status=Overdue", token: ceo);
        scheduled["data"]!["items"]!.AsArray().Select(i => i!["reference"]!.GetValue<string>()).Should().NotContain(firstBody["data"]!["reference"]!.GetValue<string>());
        overdueList["data"]!["items"]!.AsArray().Select(i => i!["id"]!.GetValue<string>()).Should().Contain(overdueBody["data"]!["id"]!.GetValue<string>());
    }

    [Fact]
    public async Task Expenses_are_refused_to_a_role_that_does_not_confirm_payments()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (status, _) = await client.SendAsync(HttpMethod.Get, Expenses, token: education);

        status.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task An_expense_needs_a_positive_amount_and_a_description()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (noAmount, _) = await client.SendAsync(HttpMethod.Post, Expenses,
            new { category = "Other", description = "Something", amount = 0, dueAt = $"{DateTime.UtcNow.Year}-12-01" }, ceo);
        var (noDescription, _) = await client.SendAsync(HttpMethod.Post, Expenses,
            new { category = "Other", description = "", amount = 100, dueAt = $"{DateTime.UtcNow.Year}-12-01" }, ceo);

        noAmount.Should().Be(HttpStatusCode.UnprocessableEntity);
        noDescription.Should().Be(HttpStatusCode.UnprocessableEntity);
    }

    [Fact]
    public async Task A_library_document_is_uploaded_once_and_read_back_from_the_grid()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (quality, qualityKey) = await SignInWithTwoFactorAsync(client, "quality@dev.aiaetar.local");

        var (added, body) = await client.SendFormAsync(Library, new Dictionary<string, string>
        {
            ["title"] = "Quality manual",
            ["titleAr"] = "دليل الجودة",
            ["kind"] = "Guide",
            ["summary"] = "Third edition",
            ["pageCount"] = "84",
        }, SampleFiles.Pdf, "quality-manual.pdf", quality);

        added.Should().Be(HttpStatusCode.Created);
        body["data"]!["kind"]!.GetValue<string>().Should().Be("Guide");
        body["data"]!["pageCount"]!.GetValue<int>().Should().Be(84);
        var id = body["data"]!["id"]!.GetValue<string>();

        var (_, grid) = await client.SendAsync(HttpMethod.Get, $"{Library}?kind=Guide", token: quality);
        grid["data"]!["items"]!.AsArray().Select(i => i!["id"]!.GetValue<string>()).Should().Contain(id);

        using var download = await client.GetRawAsync($"{Library}/{id}/file", quality);
        download.StatusCode.Should().Be(HttpStatusCode.OK);
        download.Content.Headers.ContentType!.MediaType.Should().Be("application/pdf");
        (await download.Content.ReadAsByteArrayAsync(TestContext.Current.CancellationToken)).Should().Equal(SampleFiles.Pdf, "the reader gets the document itself");

        _ = qualityKey;
    }

    [Fact]
    public async Task Adding_to_the_library_needs_quality_manage()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");

        var (status, _) = await client.SendFormAsync(Library, new Dictionary<string, string>
        {
            ["title"] = "Something",
            ["kind"] = "Policy",
        }, SampleFiles.Pdf, "policy.pdf", officer);

        status.Should().Be(HttpStatusCode.Forbidden, "reading the library is quality.view; adding to it is quality.manage");
    }

    [Fact]
    public async Task A_library_document_that_is_not_there_is_a_404()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (quality, _) = await SignInWithTwoFactorAsync(client, "quality@dev.aiaetar.local");

        var (status, body) = await client.SendAsync(HttpMethod.Get, $"{Library}/{Guid.NewGuid()}", token: quality);

        status.Should().Be(HttpStatusCode.NotFound);
        body.ErrorCode().Should().Be("Library.NotFound");
    }
}
