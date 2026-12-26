using System.Net;

using Aiaetar.Services.Services.BulkIssueService;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.WebAPI.Tests.Common;

using static Aiaetar.WebAPI.Tests.Integration.Controllers.CertificateLifecycleTests;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// The public contact form and the staff reader that answers it: a message nobody can read is a message nobody
// answers, so both halves are tested together.
public class ContactMessageTests
{
    private const string Public = "/api/v1/public/contact";
    private const string Staff = "/api/v1/contact-messages";
    private const string Bell = "/api/v1/notifications/in-app";

    private static async Task<string> BellAs(HttpClient client, string token) =>
        (await client.SendAsync(HttpMethod.Get, Bell, token: token)).Body["data"]!["items"]!.ToJsonString();

    private static object Valid(string email = "mona@example.com") => new
    {
        name = "Mona Adel",
        email,
        phone = "+201000000000",
        message = "I would like to know when the next quality management cohort starts.",
    };

    [Fact]
    public async Task A_visitor_sends_a_message_and_staff_read_it_and_mark_it_handled()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var (sent, _) = await client.SendAsync(HttpMethod.Post, Public, Valid());
        var (ceo, _) = await client.LoginCeoAsync();
        var (listStatus, list) = await client.SendAsync(HttpMethod.Get, Staff, token: ceo);

        sent.Should().Be(HttpStatusCode.OK);
        listStatus.Should().Be(HttpStatusCode.OK);
        list["data"]!["totalItems"]!.GetValue<int>().Should().Be(1);
        var row = list["data"]!["items"]![0]!;
        row["status"]!.GetValue<string>().Should().Be("New");
        row["email"]!.GetValue<string>().Should().Be("mona@example.com", "the address is stored in lower case");

        var id = row["id"]!.GetValue<string>();
        var (detailStatus, detail) = await client.SendAsync(HttpMethod.Get, $"{Staff}/{id}", token: ceo);
        detailStatus.Should().Be(HttpStatusCode.OK);
        detail["data"]!["message"]!.GetValue<string>()
            .Should().Be("I would like to know when the next quality management cohort starts.");

        var (handledStatus, handled) = await client.SendAsync(HttpMethod.Post, $"{Staff}/{id}/handled", new { }, token: ceo);
        handledStatus.Should().Be(HttpStatusCode.OK);
        handled["data"]!["status"]!.GetValue<string>().Should().Be("Handled");
        handled["data"]!["handledAt"]!.GetValue<DateTime>().Should().NotBe(default);

        // Handled messages leave the waiting list.
        var (waitingStatus, waiting) = await client.SendAsync(HttpMethod.Get, $"{Staff}?status=New", token: ceo);
        waitingStatus.Should().Be(HttpStatusCode.OK);
        waiting["data"]!["totalItems"]!.GetValue<int>().Should().Be(0);
    }

    [Fact]
    public async Task The_form_refuses_a_missing_field_a_field_that_is_too_long_and_an_address_that_is_not_one()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var (missing, _) = await client.SendAsync(HttpMethod.Post, Public, new { name = "Mona", email = "mona@example.com", phone = "+201000000000" });
        var (tooLong, _) = await client.SendAsync(HttpMethod.Post, Public, new
        {
            name = "Mona", email = "mona@example.com", phone = "+201000000000", message = new string('x', 4001),
        });
        var (badAddress, _) = await client.SendAsync(HttpMethod.Post, Public, new
        {
            name = "Mona", email = "not-an-address", phone = "+201000000000", message = "hello",
        });

        // 422, the same answer the site's own route gave for these: the shape was fine, the content was not.
        missing.Should().Be(HttpStatusCode.UnprocessableEntity);
        tooLong.Should().Be(HttpStatusCode.UnprocessableEntity);
        badAddress.Should().Be(HttpStatusCode.UnprocessableEntity);
    }

    [Fact]
    public async Task A_filled_hidden_field_is_answered_as_success_and_stores_nothing()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var (sent, _) = await client.SendAsync(HttpMethod.Post, Public, new
        {
            name = "Bot", email = "bot@example.com", phone = "0", message = "spam", website = "http://spam.example",
        });
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, list) = await client.SendAsync(HttpMethod.Get, Staff, token: ceo);

        sent.Should().Be(HttpStatusCode.OK, "a bot learns nothing from a rejection");
        list["data"]!["totalItems"]!.GetValue<int>().Should().Be(0);
        (await BellAs(client, ceo)).Should().NotContain(InAppNotificationTypes.ContactMessageReceived,
            "a submission that stores nothing must not wake anyone up");
    }

    // The message has to reach a person, not only a register: whoever answers the form is told in the bell, and the
    // row links back to the message.
    [Fact]
    public async Task A_stored_message_reaches_the_bell_of_whoever_answers_the_form()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, before) = await client.SendAsync(HttpMethod.Get, Bell, token: ceo);

        var (sent, _) = await client.SendAsync(HttpMethod.Post, Public, Valid());
        sent.Should().Be(HttpStatusCode.OK);

        var (_, after) = await client.SendAsync(HttpMethod.Get, Bell, token: ceo);
        var item = after["data"]!["items"]![0]!;
        item["type"]!.GetValue<string>().Should().Be(InAppNotificationTypes.ContactMessageReceived);
        item["isRead"]!.GetValue<bool>().Should().BeFalse();
        item["payload"]!["name"]!.GetValue<string>().Should().Be("Mona Adel");
        item["payload"]!["email"]!.GetValue<string>().Should().Be("mona@example.com");
        item["payload"]!["excerpt"]!.GetValue<string>().Should().StartWith("I would like to know");
        after["data"]!["totalItems"]!.GetValue<int>()
            .Should().Be(before["data"]!["totalItems"]!.GetValue<int>() + 1);

        // The row points at the message it is about, which is what the bell's click-through opens.
        var (_, list) = await client.SendAsync(HttpMethod.Get, Staff, token: ceo);
        item["relatedId"]!.GetValue<string>().Should().Be(list["data"]!["items"]![0]!["id"]!.GetValue<string>());

        // A staff member without settings.manage is not told: this is the queue they cannot open.
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        (await BellAs(client, officer)).Should().NotContain(InAppNotificationTypes.ContactMessageReceived);
    }

    [Fact]
    public async Task The_reader_needs_a_signed_in_staff_session()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var (status, _) = await client.SendAsync(HttpMethod.Get, Staff);

        status.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task An_unknown_message_is_not_found()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (status, _) = await client.SendAsync(HttpMethod.Get, $"{Staff}/{Guid.NewGuid()}", token: ceo);

        status.Should().Be(HttpStatusCode.NotFound);
    }

    // The first message is, line for line, what web/src/lib/ims-registration.ts writes.
    [Fact]
    public async Task Diploma_registrations_are_listed_apart_and_export_to_excel_one_column_per_answer()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        const string registration = "تسجيل في الدبلومة المهنية في نظم الإدارة المتكاملة (IMS)\nالدولة: Egypt\nالوظيفة: QA officer\nملاحظات: first\r\nجهة العمل: not an employer";
        await client.SendAsync(HttpMethod.Post, Public, Valid());
        await client.SendAsync(HttpMethod.Post, Public, new { name = "Omar Ali", email = "omar@example.com", phone = "+201000000001", message = registration });
        var (ceo, _) = await client.LoginCeoAsync();

        var (_, list) = await client.SendAsync(HttpMethod.Get, $"{Staff}?registrations=true", token: ceo);
        var (refused, refusedBody) = await client.SendAsync(HttpMethod.Post, $"{Staff}/registrations/export", new { twoFactorCode = "000000" }, ceo);
        using var file = await client.PostRawAsync($"{Staff}/registrations/export", new { twoFactorCode = CeoCode() }, ceo);
        var bytes = await file.Content.ReadAsByteArrayAsync(TestContext.Current.CancellationToken);
        var rows = ExcelSheet.Read(new MemoryStream(bytes), 9)!;
        var (_, trail) = await client.SendAsync(HttpMethod.Get, "/api/v1/audit?entity=ContactMessage&action=Exported", token: ceo);

        list["data"]!["totalItems"]!.GetValue<int>().Should().Be(1);
        refused.Should().Be(HttpStatusCode.BadRequest);
        refusedBody.ErrorCode().Should().Be("Auth.StepUpFailed");
        rows.Should().HaveCount(2);
        rows[0].Cells.Should().Equal("Received", "Full name", "Email", "Phone", "Country", "Job title", "Employer", "Notes", "Status");
        rows[1].Cells[1..].Should().Equal("Omar Ali", "omar@example.com", "+201000000001", "Egypt", "QA officer", "",
            "first\nجهة العمل: not an employer", "New");
        trail["data"]!["items"]!.AsArray().Should().ContainSingle();
        using var workbook = DocumentFormat.OpenXml.Packaging.SpreadsheetDocument.Open(new MemoryStream(bytes), false);
        new DocumentFormat.OpenXml.Validation.OpenXmlValidator().Validate(workbook, TestContext.Current.CancellationToken).Should().BeEmpty("Excel must open the file without repairing it");
    }

    [Fact]
    public async Task Exporting_registrations_needs_both_the_inbox_and_the_export_permission()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (it, key) = await SignInWithTwoFactorAsync(client, "it@dev.aiaetar.local"); // settings.manage, no reports.export

        using var response = await client.PostRawAsync($"{Staff}/registrations/export", new { twoFactorCode = Totp.Now(key) }, it);

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }
}
