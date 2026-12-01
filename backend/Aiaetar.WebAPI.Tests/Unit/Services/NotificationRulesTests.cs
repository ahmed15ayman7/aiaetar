using Aiaetar.Data.Security;
using Aiaetar.Services.Services.NotificationService;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

public class NotificationRulesTests
{
    private static readonly EmailContent Content = new("مرحباً {name}", "Hello {name}", "السيد/ة {name}،\n\nالبرنامج: {program}", "Dear {name},\n\nProgram: {program}", "عرض", "View");

    [Fact]
    public void Values_are_escaped_and_each_language_gets_its_own()
    {
        var values = new EmailValues().Set("name", "أحمد", "<b>Ahmed</b>").Set("program", "إدارة", "Management & Ops");

        var email = EmailRenderer.Render(Content, values, englishFirst: false, "https://aiaetar.com/x?a=1&b=2", new EmailFooter("Hurghada", "info@aiaetar.com", null));

        email.Subject.Should().Be("مرحباً أحمد | Hello <b>Ahmed</b>");
        email.Html.Should().Contain("&lt;b&gt;Ahmed&lt;/b&gt;").And.NotContain("<b>Ahmed</b>");
        email.Html.Should().Contain("Management &amp; Ops").And.Contain("href=\"https://aiaetar.com/x?a=1&amp;b=2\"");
        email.Html.IndexOf("dir=\"rtl\"", StringComparison.Ordinal).Should().BeLessThan(email.Html.IndexOf("dir=\"ltr\"", StringComparison.Ordinal));
        email.Text.Should().Contain("View: https://aiaetar.com/x?a=1&b=2");
    }

    [Fact]
    public void A_missing_value_shows_a_dash_and_variables_are_listed_for_validation()
    {
        var email = EmailRenderer.Render(Content, new EmailValues().Set("name", "Omar"), englishFirst: true, null, new EmailFooter("H", "c@x.com", "https://u"));

        email.Text.Should().Contain("Program: —");
        email.Html.IndexOf("dir=\"ltr\"", StringComparison.Ordinal).Should().BeLessThan(email.Html.IndexOf("dir=\"rtl\"", StringComparison.Ordinal));
        email.Html.Should().Contain("Unsubscribe").And.NotContain(">View<", "no button without a link");
        EmailRenderer.VariablesIn("{a} and {b_c} but not {d-e}").Should().Equal("a", "b_c");
    }

    [Fact]
    public void Every_catalogue_template_uses_only_its_own_variables()
    {
        foreach (var t in EmailTemplateCatalog.All)
        {
            var used = new[] { t.SubjectAr, t.SubjectEn, t.BodyAr, t.BodyEn, t.ButtonAr, t.ButtonEn }.SelectMany(EmailRenderer.VariablesIn);
            used.Should().OnlyContain(v => t.Variables.Contains(v), t.Key);
            t.Variables.Should().OnlyContain(v => EmailTemplateCatalog.Variables.ContainsKey(v), t.Key);
            (t.ButtonUrl is null).Should().Be(t.ButtonAr is null, t.Key);
        }
    }

    [Fact]
    public void Link_tokens_are_bound_to_their_purpose_and_expire()
    {
        var clock = new TestTimeProvider { Now = DateTimeOffset.UtcNow };
        var tokens = new LinkTokens(new FakeHasher(), clock);
        var id = Guid.NewGuid();

        var lasting = tokens.Create(LinkTokens.Unsubscribe, id);
        var shortLived = tokens.Create(LinkTokens.LostCertificates, id, TimeSpan.FromHours(24));
        var tampered = shortLived[..^2] + (shortLived[^2..] == "aa" ? "bb" : "aa");

        tokens.Read(LinkTokens.Unsubscribe, lasting).Should().Be(id);
        tokens.Read(LinkTokens.NotMe, lasting).Should().BeNull("a token for one purpose is useless for another");
        tokens.Read(LinkTokens.LostCertificates, shortLived).Should().Be(id);
        tokens.Read(LinkTokens.LostCertificates, tampered).Should().BeNull();
        tokens.Read(LinkTokens.LostCertificates, "garbage").Should().BeNull();
        clock.Now = clock.Now.Value.AddHours(25);
        tokens.Read(LinkTokens.LostCertificates, shortLived).Should().BeNull();
        tokens.Read(LinkTokens.Unsubscribe, lasting).Should().Be(id, "unsubscribe links don't expire");
    }

    [Fact]
    public void Links_already_emailed_keep_working_the_payload_encoding_is_unchanged()
    {
        // Links in sent emails were built with the hand-written base64url this class used before Base64Url.
        static string OldEncode(string value) =>
            Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(value)).TrimEnd('=').Replace('+', '-').Replace('/', '_');
        var clock = new TestTimeProvider { Now = DateTimeOffset.FromUnixTimeSeconds(1_800_000_000) };
        var tokens = new LinkTokens(new FakeHasher(), clock);
        var id = Guid.NewGuid();

        var token = tokens.Create(LinkTokens.LostCertificates, id, TimeSpan.FromHours(24));

        token.Split('.')[0].Should().Be(OldEncode($"{LinkTokens.LostCertificates}|{id:N}|{1_800_000_000 + 24 * 3600}"));
    }

    private sealed class FakeHasher : IFieldEncryptor
    {
        public string Encrypt(string plaintext) => plaintext;
        public string Decrypt(string stored) => stored;
        public string Hash(string normalizedValue) =>
            Convert.ToHexStringLower(System.Security.Cryptography.HMACSHA256.HashData("test-key"u8.ToArray(), System.Text.Encoding.UTF8.GetBytes(normalizedValue)));
    }
}
