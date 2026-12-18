using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.WebAPI.Tests.Common;

using static Aiaetar.WebAPI.Tests.Integration.Controllers.CertificateLifecycleTests;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class SettingsTests
{
    private const string Settings = "/api/v1/settings";

    private static object Valid(string? nameAr = null, string? email = null, string? url = null, int? minutes = null) => new
    {
        instituteNameAr = nameAr ?? "المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية",
        instituteNameEn = "American Institute of Applied Education for Tourism & Administrative Research (AIAETAR)",
        contactEmail = email ?? "info@aiaetar.com",
        verificationBaseUrl = url ?? "https://aiaetar.com/verify",
        sessionMinutes = minutes ?? 480,
    };

    [Fact]
    public async Task An_empty_table_answers_with_the_environment_values()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (status, body) = await client.SendAsync(HttpMethod.Get, Settings, token: ceo);

        status.Should().Be(HttpStatusCode.OK);
        body["data"]!["isStored"]!.GetValue<bool>().Should().BeFalse("nothing has been saved yet");
        body["data"]!["verificationBaseUrl"]!.GetValue<string>().Should().Be("https://aiaetar.com/verify");
        body["data"]!["sessionMinutes"]!.GetValue<int>().Should().Be(480, "Sessions:SessionHours 8, in minutes");
        body["data"]!["contactEmail"]!.GetValue<string>().Should().Be("info@aiaetar.com");
        body["data"]!["instituteNameAr"]!.GetValue<string>().Should().NotBeNullOrWhiteSpace();
    }

    [Fact]
    public async Task A_saved_setting_is_read_back_and_replaces_the_previous_one()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (saved, savedBody) = await client.SendAsync(HttpMethod.Put, Settings,
            Valid(nameAr: "معهد الاختبار", email: "hello@aiaetar.com", url: "https://aiaetar.com/ar/verify", minutes: 90), ceo);
        saved.Should().Be(HttpStatusCode.OK);
        savedBody["data"]!["isStored"]!.GetValue<bool>().Should().BeTrue();

        var (_, read) = await client.SendAsync(HttpMethod.Get, Settings, token: ceo);
        read["data"]!["instituteNameAr"]!.GetValue<string>().Should().Be("معهد الاختبار");
        read["data"]!["contactEmail"]!.GetValue<string>().Should().Be("hello@aiaetar.com");
        read["data"]!["verificationBaseUrl"]!.GetValue<string>().Should().Be("https://aiaetar.com/ar/verify");
        read["data"]!["sessionMinutes"]!.GetValue<int>().Should().Be(90);

        await client.SendAsync(HttpMethod.Put, Settings, Valid(minutes: 120), ceo);
        var (_, again) = await client.SendAsync(HttpMethod.Get, Settings, token: ceo);
        again["data"]!["sessionMinutes"]!.GetValue<int>().Should().Be(120);
        again["data"]!["instituteNameAr"]!.GetValue<string>().Should().NotBe("معهد الاختبار", "the second save replaced the first");
    }

    [Fact]
    public async Task A_trailing_slash_on_the_verification_base_is_stripped_so_links_never_double_it()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        await client.SendAsync(HttpMethod.Put, Settings, Valid(url: "https://aiaetar.com/verify/"), ceo);

        var (_, read) = await client.SendAsync(HttpMethod.Get, Settings, token: ceo);
        read["data"]!["verificationBaseUrl"]!.GetValue<string>().Should().Be("https://aiaetar.com/verify");
    }

    [Fact]
    public async Task A_local_http_verification_base_is_accepted_for_the_dev_stack()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (status, _) = await client.SendAsync(HttpMethod.Put, Settings, Valid(url: "http://127.0.0.1:3000/verify"), ceo);

        status.Should().Be(HttpStatusCode.OK);
    }

    [Theory]
    [InlineData("name")]
    [InlineData("email")]
    [InlineData("url")]
    [InlineData("httpUrl")]
    [InlineData("sessionTooShort")]
    [InlineData("sessionTooLong")]
    public async Task A_field_the_institute_would_not_recognise_is_refused_with_a_field_error(string kind)
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var body = kind switch
        {
            "name" => Valid(nameAr: "   "),
            "email" => Valid(email: "not-an-email"),
            "url" => Valid(url: "aiaetar.com/verify"),
            "httpUrl" => Valid(url: "http://aiaetar.com/verify"),
            "sessionTooShort" => Valid(minutes: 5),
            _ => Valid(minutes: 600_000),
        };

        var (status, result) = await client.SendAsync(HttpMethod.Put, Settings, body, ceo);

        status.Should().Be(HttpStatusCode.UnprocessableEntity);
        var errors = result["errors"]!.AsObject();
        errors.Should().NotBeEmpty("the screen shows the message on the field itself");
        var field = kind switch
        {
            "name" => "instituteNameAr",
            "email" => "contactEmail",
            "url" or "httpUrl" => "verificationBaseUrl",
            _ => "sessionMinutes",
        };
        errors.ContainsKey(field).Should().BeTrue($"the error names {field}");
    }

    [Fact]
    public async Task Saving_settings_needs_settings_manage()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");

        var (read, _) = await client.SendAsync(HttpMethod.Get, Settings, token: officer);
        var (write, _) = await client.SendAsync(HttpMethod.Put, Settings, Valid(), officer);

        read.Should().Be(HttpStatusCode.Forbidden);
        write.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task The_endpoint_is_closed_to_anonymous_callers()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var (status, _) = await client.SendAsync(HttpMethod.Get, Settings);

        status.Should().Be(HttpStatusCode.Unauthorized);
    }
}
