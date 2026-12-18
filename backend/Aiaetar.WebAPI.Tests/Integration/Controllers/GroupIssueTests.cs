using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.WebAPI.Tests.Common;

using static Aiaetar.WebAPI.Tests.Integration.Controllers.CertificateLifecycleTests;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class GroupIssueTests
{
    private const string Group = "/api/v1/certificates/group";

    private static async Task<List<string>> PeopleAsync(HttpClient client, string token, int count)
    {
        var (_, people) = await client.SendAsync(HttpMethod.Get, $"/api/v1/people?pageSize={count}", token: token);
        return people["data"]!["items"]!.AsArray().Select(p => p!["id"]!.GetValue<string>()).ToList();
    }

    [Fact]
    public async Task A_typed_new_course_becomes_a_draft_program_and_everyone_gets_a_certificate_sent_for_approval()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var people = await PeopleAsync(client, officer, 3);
        var course = $"Group course {Guid.NewGuid():N}"[..24];

        var (status, body) = await client.SendAsync(HttpMethod.Post, Group,
            new { templateCode = "ATT", personIds = people, courseTitle = course, eligibilityConfirmed = true, submit = true }, officer);

        status.Should().Be(HttpStatusCode.OK);
        body["data"]!["programCreated"]!.GetValue<bool>().Should().BeTrue();
        body["data"]!["issued"]!.GetValue<int>().Should().Be(3);
        var (ceo, _) = await client.LoginCeoAsync();
        var programId = body["data"]!["programId"]!.GetValue<string>();
        var (_, program) = await client.SendAsync(HttpMethod.Get, $"/api/v1/programs/{programId}", token: ceo);
        program["data"]!["status"]!.GetValue<string>().Should().Be("Draft");
        program["data"]!["title"]!.GetValue<string>().Should().Be(course);
        var certificate = body["data"]!["items"]![0]!["certificateId"]!.GetValue<string>();
        var (_, details) = await client.SendAsync(HttpMethod.Get, $"/api/v1/certificates/{certificate}", token: officer);
        details["data"]!["status"]!.GetValue<string>().Should().Be("PendingApproval");
    }

    [Fact]
    public async Task The_same_course_typed_again_in_other_case_reuses_the_program_and_refuses_a_second_certificate_per_person()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var people = await PeopleAsync(client, officer, 2);
        var (_, first) = await client.SendAsync(HttpMethod.Post, Group,
            new { templateCode = "ATT", personIds = people[..1], courseTitle = "Front Office Basics X", eligibilityConfirmed = true }, officer);

        var (status, again) = await client.SendAsync(HttpMethod.Post, Group,
            new { templateCode = "ATT", personIds = people, courseTitle = "  front office basics x ", eligibilityConfirmed = true }, officer);

        status.Should().Be(HttpStatusCode.OK);
        again["data"]!["programCreated"]!.GetValue<bool>().Should().BeFalse();
        again["data"]!["programId"]!.GetValue<string>().Should().Be(first["data"]!["programId"]!.GetValue<string>());
        again["data"]!["issued"]!.GetValue<int>().Should().Be(1);
        var refused = again["data"]!["items"]!.AsArray().Single(i => i!["personId"]!.GetValue<string>() == people[0])!;
        refused["certificateId"].Should().BeNull();
        refused["errorCode"]!.GetValue<string>().Should().NotBeNullOrEmpty();
    }

    [Fact]
    public async Task A_template_issued_without_a_program_needs_no_course()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var people = await PeopleAsync(client, officer, 2);

        var (_, body) = await client.SendAsync(HttpMethod.Post, Group, new
        {
            templateCode = "APP", personIds = people, eligibilityConfirmed = true,
            fields = new Dictionary<string, string> { ["reason"] = "Volunteering at the open day" },
        }, officer);

        body["data"]!["issued"]!.GetValue<int>().Should().Be(2);
        body["data"]!["programId"].Should().BeNull();
    }

    [Fact]
    public async Task A_program_template_without_a_course_is_refused_on_the_course_field()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var people = await PeopleAsync(client, officer, 1);

        var (status, body) = await client.SendAsync(HttpMethod.Post, Group,
            new { templateCode = "TRN", personIds = people, eligibilityConfirmed = true }, officer);

        status.Should().Be(HttpStatusCode.BadRequest);
        body["errorCode"]!.GetValue<string>().Should().Be("GroupIssue.CourseRequired");
    }

    [Fact]
    public async Task Group_issue_needs_the_draft_permission()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (editor, _) = await SignInWithTwoFactorAsync(client, "editor@dev.aiaetar.local");

        var (status, _) = await client.SendAsync(HttpMethod.Post, Group,
            new { templateCode = "APP", personIds = new[] { Guid.NewGuid() }, eligibilityConfirmed = true }, editor);

        status.Should().Be(HttpStatusCode.Forbidden);
    }
}
