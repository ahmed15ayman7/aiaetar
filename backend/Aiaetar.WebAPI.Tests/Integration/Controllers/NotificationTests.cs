using System.Net;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

using Aiaetar.Data.Contexts;
using Aiaetar.WebAPI.Helpers;
using Aiaetar.WebAPI.Tests.Common;

using static Aiaetar.WebAPI.Tests.Integration.Controllers.CertificateLifecycleTests;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public partial class NotificationTests
{
    [Fact]
    public async Task Registering_in_an_open_cohort_emails_the_receipt_link_and_it_works()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (staff, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var personId = await CreateTraineeAsync(client, staff, "trainee.one@example.com");

        await client.SendAsync(HttpMethod.Post, $"/api/v1/cohorts/{await OpenCohortAsync(client, staff)}/enrollments", new { personId }, staff);
        var before = factory.Email.Sent.Count;
        await factory.DispatchEmailsAsync();
        var email = factory.Email.Last("trainee.one@example.com");
        var token = Link(email.Text, @"/receipt/([A-Za-z0-9_\-]+)");
        var (page, _) = await client.SendAsync(HttpMethod.Get, $"/api/v1/public/receipts/{token}");

        before.Should().Be(0, "nothing is sent inside the request");
        email.Subject.Should().Contain("تأكيد التسجيل").And.Contain("Your registration");
        email.Html.Should().Contain("إدارة الفنادق والضيافة").And.Contain("Hotel &amp; Hospitality Management").And.Contain("cid:aiaetar-seal");
        email.Text.IndexOf("السيد/ة", StringComparison.Ordinal).Should().BeLessThan(email.Text.IndexOf("Dear", StringComparison.Ordinal), "Arabic comes first");
        email.UnsubscribeUrl.Should().Contain("/api/v1/public/email/unsubscribe/");
        page.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Confirming_and_rejecting_payments_email_the_trainee_and_a_rejection_replaces_the_link()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (staff, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var personId = await CreateTraineeAsync(client, staff, "trainee.two@example.com");
        var (_, enrollment) = await client.SendAsync(HttpMethod.Post, $"/api/v1/cohorts/{await OpenCohortAsync(client, staff)}/enrollments", new { personId }, staff);
        var id = enrollment["data"]!["id"]!.GetValue<string>();
        await factory.DispatchEmailsAsync();
        var firstToken = Link(factory.Email.Last("trainee.two@example.com").Text, @"/receipt/([A-Za-z0-9_\-]+)");

        await client.SendFormAsync($"/api/v1/public/receipts/{firstToken}", SampleFiles.Receipt("IP111"), SampleFiles.Png);
        await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{id}/payment/reject", new { reason = "The image is unreadable" }, ceo);
        await factory.DispatchEmailsAsync();
        var rejection = factory.Email.Last("trainee.two@example.com");
        var secondToken = Link(rejection.Text, @"/receipt/([A-Za-z0-9_\-]+)");
        var (oldLink, _) = await client.SendAsync(HttpMethod.Get, $"/api/v1/public/receipts/{firstToken}");
        await client.SendFormAsync($"/api/v1/public/receipts/{secondToken}", SampleFiles.Receipt("IP222", 8500), SampleFiles.Png);
        await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{id}/payment/confirm", new { twoFactorCode = CeoCode() }, ceo);
        await factory.DispatchEmailsAsync();
        var confirmation = factory.Email.Last("trainee.two@example.com");

        rejection.Text.Should().Contain("The image is unreadable");
        oldLink.Should().Be(HttpStatusCode.NotFound);
        confirmation.Subject.Should().Contain("Payment received");
        confirmation.Text.Should().Contain("IP222").And.Contain("8,500");
    }

    [Fact]
    public async Task The_certificate_email_carries_the_signed_pdf_and_a_correction_says_it_replaces_the_old_one()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (staff, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var personId = await CreateTraineeAsync(client, staff, "holder@example.com");
        var (_, draft) = await client.SendAsync(HttpMethod.Post, "/api/v1/certificates",
            new { templateCode = "QLF", personId, fields = new Dictionary<string, string> { ["field"] = "Front Office" }, eligibilityConfirmed = true }, officer);
        var id = draft["data"]!["id"]!.GetValue<string>();
        await client.SendAsync(HttpMethod.Post, $"/api/v1/certificates/{id}/submit", token: officer);
        await client.SendAsync(HttpMethod.Post, $"/api/v1/certificates/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);

        await factory.DispatchEmailsAsync();
        var beforePdf = factory.Email.Sent.Count(e => e.ToAddress == "holder@example.com");
        await factory.RenderPendingPdfsAsync();
        await factory.DispatchEmailsAsync();
        var ready = factory.Email.Last("holder@example.com");
        using var pdf = await client.GetRawAsync($"/api/v1/certificates/{id}/pdf", officer);
        var pdfBytes = await pdf.Content.ReadAsByteArrayAsync(TestContext.Current.CancellationToken);

        var documentId = await UploadDocumentAsync(client, officer);
        await client.SendAsync(HttpMethod.Post, $"/api/v1/certificates/{id}/corrections",
            new { holderNameAr = "عمر مصحح", reason = "Typo", supportingDocumentFileId = documentId }, officer);
        await client.SendAsync(HttpMethod.Post, $"/api/v1/certificates/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);
        await factory.RenderPendingPdfsAsync();
        await factory.DispatchEmailsAsync();
        var corrected = factory.Email.Last("holder@example.com");

        beforePdf.Should().Be(0, "the email waits for the signed PDF");
        ready.Subject.Should().Contain("جاهزة").And.Contain("ready");
        ready.Attachment!.FileName.Should().EndWith(".pdf");
        ready.Attachment.Content.Should().Equal(pdfBytes);
        ready.UnsubscribeUrl.Should().BeNull("the certificate email isn't one a trainee can opt out of");
        corrected.Text.Should().Contain("تغني عن النسخة السابقة").And.Contain("replaces the previous one");
        corrected.Attachment!.FileName.Should().EndWith("-v2.pdf");
    }

    [Fact]
    public async Task Unsubscribing_stops_reminders_but_not_the_certificate()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (staff, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var personId = await CreateTraineeAsync(client, staff, "optout@example.com");
        var (_, enrollment) = await client.SendAsync(HttpMethod.Post, $"/api/v1/cohorts/{await OpenCohortAsync(client, staff)}/enrollments", new { personId }, staff);
        await factory.DispatchEmailsAsync();
        var token = factory.Email.Last("optout@example.com").UnsubscribeUrl!.Split("/unsubscribe/")[1];

        var (_, state) = await client.SendAsync(HttpMethod.Get, $"/api/v1/public/email/unsubscribe/{token}");
        var (unsubscribed, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/public/email/unsubscribe/{token}");
        var (again, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/public/email/unsubscribe/{token}");
        var (tampered, _) = await client.SendAsync(HttpMethod.Get, $"/api/v1/public/email/unsubscribe/{token[..^3]}abc");
        var id = enrollment["data"]!["id"]!.GetValue<string>();
        await client.SendFormAsync($"/api/v1/enrollments/{id}/receipt", SampleFiles.Receipt(), SampleFiles.Png, token: staff);
        await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{id}/payment/confirm", new { twoFactorCode = CeoCode() }, ceo);
        var sentBefore = factory.Email.Sent.Count(e => e.ToAddress == "optout@example.com");
        await factory.DispatchEmailsAsync();
        var (_, log) = await client.SendAsync(HttpMethod.Get, $"/api/v1/notifications/emails?personId={personId}&templateKey=PaymentConfirmed", token: ceo);

        state["data"]!["emailMasked"]!.GetValue<string>().Should().Be("op••••@example.com");
        state["data"]!["unsubscribed"]!.GetValue<bool>().Should().BeFalse();
        unsubscribed.Should().Be(HttpStatusCode.OK);
        again.Should().Be(HttpStatusCode.OK);
        tampered.Should().Be(HttpStatusCode.NotFound);
        factory.Email.Sent.Count(e => e.ToAddress == "optout@example.com").Should().Be(sentBefore);
        log["data"]!["items"]![0]!["status"]!.GetValue<string>().Should().Be("Skipped");
    }

    [Fact]
    public async Task Forgot_password_sends_a_single_use_link_and_unknown_emails_get_the_same_answer()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var (known, knownBody) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/forgot-password", new { email = "editor@dev.aiaetar.local" });
        var (unknown, unknownBody) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/forgot-password", new { email = "nobody@example.com" });
        await factory.DispatchEmailsAsync();
        var email = factory.Email.Last("editor@dev.aiaetar.local");
        var (userId, token) = ResetLink(email.Text);
        var (reset, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/reset-password", new { userId, token, newPassword = "Brand-New-Pass-42" });
        var (reused, reusedBody) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/reset-password", new { userId, token, newPassword = "Another-Pass-43" });
        var (login, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login", new { email = "editor@dev.aiaetar.local", password = "Brand-New-Pass-42" });

        known.Should().Be(HttpStatusCode.OK);
        unknown.Should().Be(HttpStatusCode.OK);
        unknownBody["message"]!.GetValue<string>().Should().Be(knownBody["message"]!.GetValue<string>());
        factory.Email.Sent.Should().NotContain(e => e.ToAddress == "nobody@example.com");
        reset.Should().Be(HttpStatusCode.OK);
        reused.Should().Be(HttpStatusCode.BadRequest);
        reusedBody.ErrorCode().Should().Be("Auth.ResetLinkInvalid");
        login.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task A_new_user_gets_an_invitation_instead_of_a_password()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (it, _) = await SignInWithTwoFactorAsync(client, "it@dev.aiaetar.local");

        var (created, body) = await client.SendAsync(HttpMethod.Post, "/api/v1/users",
            new { email = "invited@dev.aiaetar.local", fullName = "Invited Person", role = "editor", preferredLanguage = "en" }, it);
        created.Should().Be(HttpStatusCode.Created, "the account is created before anything is dispatched; the API said {0}", body.ToJsonString());
        var id = body["data"]!["id"]!.GetValue<string>();
        await factory.DispatchEmailsAsync();
        var invitation = factory.Email.Last("invited@dev.aiaetar.local");
        if (invitation is null)
        {
            // The row, not an empty list: the outbox's own state is the evidence for why nothing was sent.
            await using var scope = factory.Services.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
            var rows = await db.EmailMessages.Where(m => m.ToAddress == "invited@dev.aiaetar.local")
                .Select(m => new { m.TemplateKey, m.Status, m.Attempts, m.NextAttemptAt, m.LastError })
                .ToListAsync();
            invitation.Should().NotBeNull(
                "the invitation is queued inside the request and sent by the next dispatch; the outbox holds: "
                + (rows.Count == 0
                    ? "no row at all"
                    : string.Join(" | ", rows.Select(r => $"{r.TemplateKey} status={r.Status} attempts={r.Attempts} next={r.NextAttemptAt:O} error={r.LastError}"))));
        }

        var (userId, token) = ResetLink(invitation!.Text);
        var (set, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/reset-password", new { userId, token, newPassword = "Chosen-Password-77" });
        var (login, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login", new { email = "invited@dev.aiaetar.local", password = "Chosen-Password-77" });
        var (resend, resendBody) = await client.SendAsync(HttpMethod.Post, $"/api/v1/users/{id}/invitation", token: it);

        created.Should().Be(HttpStatusCode.Created);
        invitation.Text.IndexOf("Invited Person", StringComparison.Ordinal).Should().BeLessThan(invitation.Text.IndexOf("تم إنشاء", StringComparison.Ordinal),
            "an English-preferring user reads English first");
        set.Should().Be(HttpStatusCode.OK);
        login.Should().Be(HttpStatusCode.OK);
        resend.Should().Be(HttpStatusCode.Conflict);
        resendBody.ErrorCode().Should().Be("Users.AlreadyActivated");
    }

    [Fact]
    public async Task A_sign_in_from_a_new_device_sends_an_alert_whose_not_me_button_ends_every_session()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (_, refresh) = await client.LoginAsync("editor@dev.aiaetar.local"); // first sign-in ever: no alert
        var other = factory.CreateClient();
        other.DefaultRequestHeaders.UserAgent.ParseAdd("Mozilla/5.0 (Unknown Tablet)");

        await other.LoginAsync("editor@dev.aiaetar.local");
        await client.LoginAsync("editor@dev.aiaetar.local"); // same device as before: no alert
        await factory.DispatchEmailsAsync();
        var alerts = factory.Email.Sent.Where(e => e.ToAddress == "editor@dev.aiaetar.local").ToList();
        var token = Uri.UnescapeDataString(Link(alerts.Single().Text, @"not-me\?token=([^\s]+)"));
        var (notMe, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/not-me", new { token });
        var (refreshAfter, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/refresh", new { refreshToken = refresh });
        var (forged, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/not-me", new { token = token[..^4] + "AAAA" });

        alerts.Single().Subject.Should().Contain("جهاز جديد");
        alerts.Single().Text.Should().Contain("Unknown Tablet");
        notMe.Should().Be(HttpStatusCode.OK);
        refreshAfter.Should().Be(HttpStatusCode.Unauthorized);
        forged.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Changing_someone_s_permissions_tells_them_and_the_ceo_who_did_it()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (it, _) = await SignInWithTwoFactorAsync(client, "it@dev.aiaetar.local");
        var (_, users) = await client.SendAsync(HttpMethod.Get, "/api/v1/users?search=editor@dev", token: it);
        var editorId = users["data"]!["items"]!.AsArray().Single(u => u!["email"]!.GetValue<string>() == "editor@dev.aiaetar.local")!["id"]!.GetValue<string>();

        await client.SendAsync(HttpMethod.Put, $"/api/v1/users/{editorId}/permissions", new { grants = new[] { "inbox.view" }, denials = Array.Empty<string>() }, it);
        await factory.DispatchEmailsAsync();

        var toEditor = factory.Email.Last("editor@dev.aiaetar.local");
        var toCeo = factory.Email.Last("ceo@dev.aiaetar.local");
        toEditor.Subject.Should().Contain("إشعار أمني");
        toEditor.Text.Should().Contain("Eng. Khaled").And.NotContain("not-me");
        toCeo.Subject.Should().Contain("Security notice");
    }

    [Fact]
    public async Task Template_edits_are_checked_previewed_used_and_can_be_reset()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        const string Url = "/api/v1/notifications/templates/PasswordReset";
        var (_, current) = await client.SendAsync(HttpMethod.Get, Url, token: ceo);
        var edit = new
        {
            subjectAr = "كلمة المرور",
            subjectEn = "Your password",
            bodyAr = "{name}، اضغط الزر.",
            bodyEn = "{name}, press the button.",
            buttonAr = "متابعة",
            buttonEn = "Continue",
        };

        var (unknown, unknownBody) = await client.SendAsync(HttpMethod.Put, Url, edit with { bodyEn = "{name} {secret}" }, ceo);
        var (preview, previewBody) = await client.SendAsync(HttpMethod.Post, $"{Url}/preview", edit, ceo);
        var (saved, _) = await client.SendAsync(HttpMethod.Put, Url, edit, ceo);
        await client.SendAsync(HttpMethod.Post, "/api/v1/auth/forgot-password", new { email = "editor@dev.aiaetar.local" });
        await factory.DispatchEmailsAsync();
        var (reset, resetBody) = await client.SendAsync(HttpMethod.Post, $"{Url}/reset", token: ceo);
        var (it, _) = await client.LoginAsync("editor@dev.aiaetar.local");
        var (forbidden, _) = await client.SendAsync(HttpMethod.Get, Url, token: it);

        current["data"]!["variables"]!.AsArray().Select(v => v!["name"]!.GetValue<string>()).Should().Equal("name", "actionUrl");
        unknown.Should().Be(HttpStatusCode.UnprocessableEntity);
        unknownBody.ErrorCode().Should().Be("Notifications.UnknownVariables");
        unknownBody["errors"]!["body"]![0]!.GetValue<string>().Should().Contain("{secret}");
        preview.Should().Be(HttpStatusCode.OK);
        previewBody["data"]!["html"]!.GetValue<string>().Should().Contain("أحمد محمد").And.Contain("Continue");
        saved.Should().Be(HttpStatusCode.OK);
        factory.Email.Last("editor@dev.aiaetar.local").Subject.Should().Be("كلمة المرور | Your password");
        reset.Should().Be(HttpStatusCode.OK);
        resetBody["data"]!["subjectEn"]!.GetValue<string>().Should().Be("Reset your password");
        forbidden.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Repeated_forgot_password_requests_send_one_email_an_hour()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        for (var i = 0; i < 5; i++)
            (await client.SendAsync(HttpMethod.Post, "/api/v1/auth/forgot-password", new { email = "editor@dev.aiaetar.local" })).Status.Should().Be(HttpStatusCode.OK);
        await factory.DispatchEmailsAsync();
        factory.Clock.Now = DateTimeOffset.UtcNow.AddMinutes(61);
        await client.SendAsync(HttpMethod.Post, "/api/v1/auth/forgot-password", new { email = "editor@dev.aiaetar.local" });
        await factory.DispatchEmailsAsync();

        factory.Email.Sent.Count(e => e.ToAddress == "editor@dev.aiaetar.local").Should().Be(2);
    }

    [Fact]
    public async Task A_failing_mail_server_is_retried_with_growing_gaps_then_given_up_and_can_be_retried()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        await client.SendAsync(HttpMethod.Post, "/api/v1/auth/forgot-password", new { email = "editor@dev.aiaetar.local" });
        factory.Email.FailWith = "421 Service not available";
        var start = DateTimeOffset.UtcNow;

        var gaps = new List<TimeSpan>();
        for (var attempt = 1; attempt <= 5; attempt++)
        {
            await factory.DispatchEmailsAsync();
            var (_, log) = await client.SendAsync(HttpMethod.Get, "/api/v1/notifications/emails?templateKey=PasswordReset", token: ceo);
            var row = log["data"]!["items"]![0]!;
            row["attempts"]!.GetValue<int>().Should().Be(attempt);
            if (attempt < 5)
            {
                var next = row["nextAttemptAt"]!.GetValue<DateTime>();
                gaps.Add(next - (factory.Clock.Now ?? start).UtcDateTime);
                factory.Clock.Now = new DateTimeOffset(next, TimeSpan.Zero).AddSeconds(1);
            }
        }

        var (_, failed) = await client.SendAsync(HttpMethod.Get, "/api/v1/notifications/emails?templateKey=PasswordReset&status=Failed", token: ceo);
        var id = failed["data"]!["items"]![0]!["id"]!.GetValue<string>();
        factory.Email.FailWith = null;
        var (retried, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/notifications/emails/{id}/retry", token: ceo);
        await factory.DispatchEmailsAsync();

        gaps.Should().BeInAscendingOrder();
        gaps[0].Should().BeCloseTo(TimeSpan.FromMinutes(1), TimeSpan.FromSeconds(30));
        failed["data"]!["items"]![0]!["lastError"]!.GetValue<string>().Should().Contain("421");
        retried.Should().Be(HttpStatusCode.OK);
        factory.Email.Sent.Should().ContainSingle(e => e.ToAddress == "editor@dev.aiaetar.local");
    }

    [Fact]
    public async Task The_daily_limit_holds_messages_back_and_security_mail_goes_first()
    {
        await using var factory = new ApiFactory { Settings = new Dictionary<string, string> { ["Email:DailyLimit"] = "3" } };
        var client = factory.CreateClient();
        var (staff, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var cohort = await OpenCohortAsync(client, staff);
        for (var i = 0; i < 3; i++)
            await client.SendAsync(HttpMethod.Post, $"/api/v1/cohorts/{cohort}/enrollments", new { personId = await CreateTraineeAsync(client, staff, $"limit{i}@example.com", i) }, staff);
        await client.SendAsync(HttpMethod.Post, "/api/v1/auth/forgot-password", new { email = "editor@dev.aiaetar.local" });

        // The seeded log already holds one email sent within 24 hours (the CEO's digest), so 2 more fit today.
        var sent = await factory.DispatchEmailsAsync();
        var held = await factory.DispatchEmailsAsync();

        sent.Should().Be(2);
        held.Should().Be(0);
        factory.Email.Sent[0].ToAddress.Should().Be("editor@dev.aiaetar.local", "a password reset outranks registration emails");
    }

    [Fact]
    public async Task The_scheduler_sends_reminders_and_the_8am_digest_once()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (staff, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();

        // A cohort starting tomorrow (Cairo) with one trainee.
        var (_, programs) = await client.SendAsync(HttpMethod.Get, "/api/v1/programs?pageSize=1", token: staff);
        var tomorrow = DateOnly.FromDateTime(Aiaetar.Services.Helper.CairoTime.FromUtc(DateTime.UtcNow)).AddDays(1);
        var (_, cohort) = await client.SendAsync(HttpMethod.Post, "/api/v1/cohorts", new
        {
            programId = programs["data"]!["items"]![0]!["id"]!.GetValue<string>(),
            type = "Open",
            status = "Open",
            startDate = tomorrow,
            endDate = tomorrow.AddDays(10),
            location = "Hurghada",
            locationAr = "الغردقة",
        }, staff);
        var cohortId = cohort["data"]!["id"]!.GetValue<string>();
        await client.SendAsync(HttpMethod.Post, $"/api/v1/cohorts/{cohortId}/enrollments", new { personId = await CreateTraineeAsync(client, staff, "tomorrow@example.com") }, staff);

        var first = await factory.RunNotificationSchedulerAsync();
        var second = await factory.RunNotificationSchedulerAsync();

        // 08:20 Cairo tomorrow (the seeded log already has today's digest): the digest, once.
        var cairoEight = Aiaetar.Services.Helper.CairoTime.ToUtc(Aiaetar.Services.Helper.CairoTime.FromUtc(DateTime.UtcNow).Date.AddDays(1).AddHours(8).AddMinutes(20));
        factory.Clock.Now = new DateTimeOffset(cairoEight, TimeSpan.Zero);
        var morning = await factory.RunNotificationSchedulerAsync();
        var laterThatHour = await factory.RunNotificationSchedulerAsync();
        await factory.DispatchEmailsAsync();

        first.CohortReminders.Should().Be(1);
        second.CohortReminders.Should().Be(0, "each reminder goes out once");
        first.ExpiryReminders.Should().BeGreaterThanOrEqualTo(0);
        morning.Digests.Should().Be(1);
        laterThatHour.Digests.Should().Be(0);
        factory.Email.Sent.Should().Contain(e => e.ToAddress == "tomorrow@example.com" && e.Subject.Contains("tomorrow"));
        factory.Email.Sent.Should().Contain(e => e.ToAddress == "ceo@dev.aiaetar.local" && e.Subject.Contains("Waiting for you"));
    }

    [Fact]
    public async Task An_expiring_certificate_gets_one_reminder_30_days_ahead()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, issued) = await client.SendAsync(HttpMethod.Get, "/api/v1/certificates?status=Expired&pageSize=1", token: ceo);
        var expiresAt = issued["data"]!["items"]![0]!["expiresAt"]!.GetValue<DateTime>();

        factory.Clock.Now = new DateTimeOffset(expiresAt.AddDays(-20), TimeSpan.Zero);
        var first = await factory.RunNotificationSchedulerAsync();
        var second = await factory.RunNotificationSchedulerAsync();

        first.ExpiryReminders.Should().BeGreaterThanOrEqualTo(1);
        second.ExpiryReminders.Should().Be(0);
    }

    [Fact]
    public async Task A_lost_certificate_request_emails_a_24_hour_link_to_all_the_holder_s_certificates()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (staff, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var personId = await CreateTraineeAsync(client, staff, "lost@example.com", passport: "LOST12345");
        var (_, draft) = await client.SendAsync(HttpMethod.Post, "/api/v1/certificates",
            new { templateCode = "QLF", personId, fields = new Dictionary<string, string> { ["field"] = "Housekeeping" }, eligibilityConfirmed = true }, officer);
        var id = draft["data"]!["id"]!.GetValue<string>();
        await client.SendAsync(HttpMethod.Post, $"/api/v1/certificates/{id}/submit", token: officer);
        await client.SendAsync(HttpMethod.Post, $"/api/v1/certificates/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);

        var (known, knownBody) = await client.SendAsync(HttpMethod.Post, "/api/v1/public/verify/lost-certificates", new { idNumber = "lost-12345", idType = "Passport" });
        var (repeat, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/public/verify/lost-certificates", new { idNumber = "LOST12345", idType = "Passport" });
        var (unknown, unknownBody) = await client.SendAsync(HttpMethod.Post, "/api/v1/public/verify/lost-certificates", new { idNumber = "NOPE99999", idType = "Passport" });
        await factory.DispatchEmailsAsync();
        var email = factory.Email.Last("lost@example.com");
        var token = Link(email.Text, @"/verify/holder/([A-Za-z0-9_\-\.]+)");
        var (list, listBody) = await client.SendAsync(HttpMethod.Get, $"/api/v1/public/verify/holder/{token}");
        factory.Clock.Now = DateTimeOffset.UtcNow.AddHours(25);
        var (expired, _) = await client.SendAsync(HttpMethod.Get, $"/api/v1/public/verify/holder/{token}");

        known.Should().Be(HttpStatusCode.OK);
        repeat.Should().Be(HttpStatusCode.OK);
        unknownBody["message"]!.GetValue<string>().Should().Be(knownBody["message"]!.GetValue<string>());
        factory.Email.Sent.Count(e => e.ToAddress == "lost@example.com" && e.Subject.Contains("certificates")).Should().Be(1, "one per hour");
        list.Should().Be(HttpStatusCode.OK);
        listBody["data"]!["results"]!.AsArray().Should().ContainSingle(r => r!["certificate"]!["serial"]!.GetValue<string>().StartsWith("QLF-004-"));
        expired.Should().Be(HttpStatusCode.NotFound);
    }

    private static async Task<string> CreateTraineeAsync(HttpClient client, string token, string email, int n = 0, string? passport = null)
    {
        var (status, body) = await client.SendAsync(HttpMethod.Post, "/api/v1/people", new
        {
            fullName = "Omar Test Trainee",
            fullNameAr = "عمر متدرب",
            idDocumentType = "Passport",
            idNumber = passport ?? $"T{Guid.NewGuid().ToString("N")[..8].ToUpperInvariant()}{n}",
            nationality = "JO",
            phone = $"+9627900000{n:00}",
            email,
            roles = new[] { new { role = "Trainee" } },
        }, token);
        if (status != HttpStatusCode.Created)
            throw new InvalidOperationException($"Creating a trainee failed: {status} {body.ToJsonString()}");
        return body["data"]!["id"]!.GetValue<string>();
    }

    private static async Task<string> OpenCohortAsync(HttpClient client, string access)
    {
        var (_, list) = await client.SendAsync(HttpMethod.Get, "/api/v1/cohorts?status=Open", token: access);
        return list["data"]!["items"]!.AsArray().First(c => c!["code"]!.GetValue<string>().StartsWith("PRG-DIP-001"))!["id"]!.GetValue<string>();
    }

    private static string Link(string text, string pattern) =>
        Regex.Match(text, pattern) is { Success: true } match ? match.Groups[1].Value : throw new InvalidOperationException($"No link matching {pattern} in:\n{text}");

    // /set-password or /reset-password?user={id}&token={token}
    private static (string UserId, string Token) ResetLink(string text)
    {
        var match = ResetLinkPattern().Match(text);
        return (match.Groups[1].Value, Uri.UnescapeDataString(match.Groups[2].Value));
    }

    [GeneratedRegex(@"password\?user=([0-9a-f\-]+)&token=([^\s]+)")]
    private static partial Regex ResetLinkPattern();
}
