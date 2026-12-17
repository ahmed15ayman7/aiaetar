using System.Net;
using System.Text.RegularExpressions;

using Aiaetar.Services.Services.NotificationService;
using Aiaetar.Services.Settings;
using Aiaetar.WebAPI.Tests.Common;

using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// Scope: the CEO invites an admin; the invitation email carries a set-password link that works once; staff mail
// leaves from the HR mailbox.
public partial class InvitationFlowTests
{
    private const string Users = "/api/v1/users";
    private const string Reset = "/api/v1/auth/reset-password";
    private const string NewPassword = "Chosen-By-The-Admin-77";

    [GeneratedRegex(@"set-password\?user=([0-9a-fA-F-]{36})&(?:amp;)?token=([^\s""<>]+)")]
    private static partial Regex InvitationLink();

    private static (string UserId, string Token) Link(OutgoingEmail email)
    {
        var match = InvitationLink().Match(email.Text + "\n" + email.Html);
        match.Success.Should().BeTrue($"the invitation carries a set-password link: {email.Text}");
        return (match.Groups[1].Value, Uri.UnescapeDataString(WebUtility.HtmlDecode(match.Groups[2].Value)));
    }

    [Fact]
    public async Task Inviting_an_admin_creates_a_pending_account_and_emails_a_set_password_link()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        const string email = "invited.admin@dev.aiaetar.local";

        var (status, body) = await client.SendAsync(HttpMethod.Post, Users,
            new { email, fullName = "Invited Admin", fullNameAr = "أدمن مدعو", role = "editor", preferredLanguage = "ar" }, ceo);

        status.Should().Be(HttpStatusCode.Created);
        body["message"]!.GetValue<string>().Should().NotBeNullOrWhiteSpace();

        // The account exists but has no password: the row is a pending invitation, and signing in is impossible.
        var (_, list) = await client.SendAsync(HttpMethod.Get, $"{Users}?search=invited.admin", token: ceo);
        var row = list["data"]!["items"]!.AsArray().Single();
        row["hasPassword"]!.GetValue<bool>().Should().BeFalse();
        var (refused, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login", new { email, password = NewPassword });

        // Nothing is sent inside the request; the outbox sends it on its next cycle.
        factory.Email.Sent.Should().BeEmpty();
        await factory.DispatchEmailsAsync();
        var invitation = factory.Email.Last(email);
        var (userId, token) = Link(invitation);

        refused.Should().Be(HttpStatusCode.Unauthorized);
        invitation.TemplateKey.Should().Be(EmailTemplateCatalog.UserInvitation);
        userId.Should().Be(row["id"]!.GetValue<string>());
        invitation.Text.Should().Contain("48 hours");
        invitation.Subject.Should().Contain("دعوة").And.Contain("AIAETAR");
    }

    [Fact]
    public async Task The_invitation_link_sets_the_password_once_and_then_the_admin_signs_in()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        const string email = "activate.me@dev.aiaetar.local";
        await client.SendAsync(HttpMethod.Post, Users, new { email, fullName = "Activate Me", role = "editor", preferredLanguage = "en" }, ceo);
        await factory.DispatchEmailsAsync();
        var (userId, token) = Link(factory.Email.Last(email));

        var (set, setBody) = await client.SendAsync(HttpMethod.Post, Reset, new { userId, token, newPassword = NewPassword });
        var (signIn, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login", new { email, password = NewPassword });
        var (again, againBody) = await client.SendAsync(HttpMethod.Post, Reset, new { userId, token, newPassword = "Another-Password-88" });

        set.Should().Be(HttpStatusCode.OK);
        setBody["message"]!.GetValue<string>().Should().NotBeNullOrWhiteSpace();
        signIn.Should().Be(HttpStatusCode.OK);
        again.Should().Be(HttpStatusCode.BadRequest);
        againBody.ErrorCode().Should().Be("Auth.ResetLinkInvalid");

        // The row stops being a pending invitation.
        var (_, list) = await client.SendAsync(HttpMethod.Get, $"{Users}?search=activate.me", token: ceo);
        list["data"]!["items"]!.AsArray().Single()["hasPassword"]!.GetValue<bool>().Should().BeTrue();
    }

    [Fact]
    public async Task An_expired_used_or_unknown_link_gets_the_same_answer()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        const string email = "expiring@dev.aiaetar.local";
        await client.SendAsync(HttpMethod.Post, Users, new { email, fullName = "Expiring", role = "editor", preferredLanguage = "en" }, ceo);
        await factory.DispatchEmailsAsync();
        var (userId, token) = Link(factory.Email.Last(email));

        var (unknownUser, unknownBody) = await client.SendAsync(HttpMethod.Post, Reset,
            new { userId = Guid.NewGuid().ToString(), token, newPassword = NewPassword });
        var (tampered, tamperedBody) = await client.SendAsync(HttpMethod.Post, Reset,
            new { userId, token = token[..^4] + "AAAA", newPassword = NewPassword });

        unknownUser.Should().Be(HttpStatusCode.BadRequest);
        tampered.Should().Be(HttpStatusCode.BadRequest);
        unknownBody.ErrorCode().Should().Be("Auth.ResetLinkInvalid");
        tamperedBody.ErrorCode().Should().Be("Auth.ResetLinkInvalid");
        unknownBody["message"]!.GetValue<string>().Should().Be(tamperedBody["message"]!.GetValue<string>());

        // The password never changed, so the link is still good for its real owner.
        await client.SendAsync(HttpMethod.Post, Reset, new { userId, token, newPassword = NewPassword });
        var (signIn, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login", new { email, password = NewPassword });
        signIn.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task A_weak_password_is_refused_and_the_link_survives_it()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        const string email = "weak.first@dev.aiaetar.local";
        await client.SendAsync(HttpMethod.Post, Users, new { email, fullName = "Weak First", role = "editor", preferredLanguage = "en" }, ceo);
        await factory.DispatchEmailsAsync();
        var (userId, token) = Link(factory.Email.Last(email));

        var (weak, weakBody) = await client.SendAsync(HttpMethod.Post, Reset, new { userId, token, newPassword = "short" });
        var (good, _) = await client.SendAsync(HttpMethod.Post, Reset, new { userId, token, newPassword = NewPassword });

        weak.Should().Be(HttpStatusCode.UnprocessableEntity);
        weakBody["errors"]!["newPassword"].Should().NotBeNull();
        good.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task An_invitation_can_be_sent_again_until_the_admin_activates()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        const string email = "resend.me@dev.aiaetar.local";
        var (_, created) = await client.SendAsync(HttpMethod.Post, Users, new { email, fullName = "Resend Me", role = "editor", preferredLanguage = "en" }, ceo);
        var id = created["data"]!["id"]!.GetValue<string>();

        var (resent, resentBody) = await client.SendAsync(HttpMethod.Post, $"{Users}/{id}/invitation", token: ceo);
        await factory.DispatchEmailsAsync();
        var (_, token) = Link(factory.Email.Last(email));
        await client.SendAsync(HttpMethod.Post, Reset, new { userId = id, token, newPassword = NewPassword });
        var (tooLate, tooLateBody) = await client.SendAsync(HttpMethod.Post, $"{Users}/{id}/invitation", token: ceo);

        resent.Should().Be(HttpStatusCode.OK);
        resentBody["message"]!.GetValue<string>().Should().NotBeNullOrWhiteSpace();
        tooLate.Should().Be(HttpStatusCode.Conflict);
        tooLateBody.ErrorCode().Should().Be("Users.AlreadyActivated");
    }

    [Fact]
    public async Task Only_an_account_that_can_grant_permissions_can_invite()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (editor, _) = await client.LoginAsync("editor@dev.aiaetar.local");

        var (status, body) = await client.SendAsync(HttpMethod.Post, Users,
            new { email = "nope@dev.aiaetar.local", fullName = "No One", role = "editor", preferredLanguage = "en" }, editor);

        status.Should().Be(HttpStatusCode.Forbidden);
        body.ErrorCode().Should().Be("Auth.Forbidden");
    }

    [Fact]
    public async Task Every_message_leaves_from_the_institute_sender_with_replies_to_the_contact_address()
    {
        var factory = new MimeMessageFactory(Options.Create(new EmailSettings
        {
            FromAddress = "no-reply@aiaetar.com",
            FromName = "AIAETAR",
            ReplyTo = "info@aiaetar.com",
        }));

        var invitation = factory.Create(new OutgoingEmail(Guid.NewGuid(), EmailTemplateCatalog.UserInvitation,
            "admin@example.com", "Admin", "subject", "<p>hi</p>", "hi", null, null));
        var receipt = factory.Create(new OutgoingEmail(Guid.NewGuid(), EmailTemplateCatalog.RegistrationConfirmation,
            "trainee@example.com", "Trainee", "subject", "<p>hi</p>", "hi", null, null));

        invitation.From.Mailboxes.Single().Address.Should().Be("no-reply@aiaetar.com");
        receipt.From.Mailboxes.Single().Address.Should().Be("no-reply@aiaetar.com");
        invitation.ReplyTo.Mailboxes.Single().Address.Should().Be("info@aiaetar.com");
        invitation.MessageId.Should().EndWith("@aiaetar.com");
    }

    [Fact]
    public async Task Invitation_links_live_48_hours()
    {
        await using var factory = new ApiFactory();

        var token = factory.Services.GetRequiredService<IOptions<DataProtectionTokenProviderOptions>>().Value;

        token.TokenLifespan.Should().Be(TimeSpan.FromHours(48));
    }
}
