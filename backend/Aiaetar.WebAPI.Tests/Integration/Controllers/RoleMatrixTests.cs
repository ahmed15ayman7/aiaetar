using System.Net;
using System.Text;

using Aiaetar.Services.Authorization;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// Role-by-role security matrix, run against the dev seed. Every check is recorded (role, check, expected, actual,
// pass/fail); the table is written to the path in ROLE_MATRIX_OUT when set, and the test fails on any row that failed.
public class RoleMatrixTests
{
    private const string Api = "/api/v1";

    private sealed record Row(string Role, string Check, string Expected, string Actual, bool Pass);

    private static readonly List<Row> Rows = [];
    private static void Record(string role, string check, string expected, string actual, bool pass) => Rows.Add(new(role, check, expected, actual, pass));
    private static void Expect(string role, string check, HttpStatusCode expected, HttpStatusCode actual) =>
        Record(role, check, ((int)expected).ToString(), ((int)actual).ToString(), expected == actual);
    private static void ExpectAny(string role, string check, string expected, HttpStatusCode actual, params HttpStatusCode[] ok) =>
        Record(role, check, expected, ((int)actual).ToString(), ok.Contains(actual));

    private static readonly (string Role, string Email, bool TwoFactor)[] Accounts =
    [
        (RoleTemplates.Ceo, "ceo@dev.aiaetar.local", true),
        (RoleTemplates.CertificatesOfficer, "certificates@dev.aiaetar.local", true),
        (RoleTemplates.EducationManager, "education@dev.aiaetar.local", false),
        (RoleTemplates.QualityManager, "quality@dev.aiaetar.local", true),
        (RoleTemplates.ItAdmin, "it@dev.aiaetar.local", true),
        (RoleTemplates.EditorChief, "chief-editor@dev.aiaetar.local", false),
        (RoleTemplates.Editor, "editor@dev.aiaetar.local", false),
    ];

    private static async Task<string> TokenAsync(HttpClient client, string email, bool twoFactor)
    {
        if (email.StartsWith("ceo@"))
            return (await client.LoginCeoAsync()).Access;
        if (email.StartsWith("it@"))
        {
            var (a, _) = await client.LoginAsync(email);
            var (_, setup) = await client.SendAsync(HttpMethod.Get, $"{Api}/auth/2fa/setup", token: a);
            var (_, enabled) = await client.SendAsync(HttpMethod.Post, $"{Api}/auth/2fa/enable", new { code = Totp.Now(setup["data"]!["sharedKey"]!.GetValue<string>()) }, a);
            return enabled["data"]!["tokens"]!["accessToken"]!.GetValue<string>();
        }
        if (email.StartsWith("certificates@") || email.StartsWith("quality@"))
            return (await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, email)).Access;
        return (await client.LoginAsync(email)).Access;
    }

    [Fact]
    public async Task Role_matrix()
    {
        Rows.Clear();
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var tokens = new Dictionary<string, string>();
        foreach (var (role, email, tf) in Accounts)
            tokens[role] = await TokenAsync(client, email, tf);

        // 1. Every guarded route family against every role: allowed exactly when the role template holds the permission.
        (string Name, string Url, string Permission)[] routes =
        [
            ("GET /users", $"{Api}/users", Permissions.UsersManage),
            ("GET /audit", $"{Api}/audit", Permissions.AuditView),
            ("GET /documents", $"{Api}/documents", Permissions.DocumentsView),
            ("GET /certificates", $"{Api}/certificates", Permissions.CertificatesView),
            ("GET /people", $"{Api}/people", Permissions.PeopleView),
            ("GET /assessments", $"{Api}/assessments", Permissions.QualityView),
            ("GET /findings", $"{Api}/findings", Permissions.QualityView),
            ("GET /departments/quality", $"{Api}/departments/quality", Permissions.QualityView),
            ("GET /departments/training", $"{Api}/departments/training", Permissions.PeopleView),
            ("GET /certificates/approvals", $"{Api}/certificates/approvals", Permissions.CertificatesApprove),
        ];
        foreach (var (role, _, _) in Accounts)
        foreach (var (name, url, permission) in routes)
        {
            var (status, _) = await client.SendAsync(HttpMethod.Get, url, token: tokens[role]);
            var allowed = RoleTemplates.PermissionsOf(role).Contains(permission);
            Expect(role, $"{name} ({permission})", allowed ? HttpStatusCode.OK : HttpStatusCode.Forbidden, status);
        }
        foreach (var (name, url, _) in routes)
        {
            var (status, _) = await client.SendAsync(HttpMethod.Get, url);
            Expect("anonymous", $"{name} without a token", HttpStatusCode.Unauthorized, status);
        }

        // 2. Documents: preparer, approver and bystanders.
        var (_, facilities) = await client.SendAsync(HttpMethod.Get, $"{Api}/facilities?search=red%20sea", token: tokens[RoleTemplates.CertificatesOfficer]);
        var facilityId = facilities["data"]!["items"]![0]!["id"]!.GetValue<string>();
        var officer = tokens[RoleTemplates.CertificatesOfficer];
        var (_, uploaded) = await client.SendFormAsync($"{Api}/documents/files", new Dictionary<string, string>(), SampleFiles.Pdf, "report.pdf", officer);
        var fileId = uploaded["data"]!["id"]!.GetValue<string>();
        var (_, draft) = await client.SendAsync(HttpMethod.Post, $"{Api}/documents", new { kind = "InternalAudit", facilityId, sourceFileId = fileId }, officer);
        var docId = draft["data"]!["id"]!.GetValue<string>();

        foreach (var role in new[] { RoleTemplates.Editor, RoleTemplates.EditorChief, RoleTemplates.ItAdmin })
        {
            var (read, _) = await client.SendAsync(HttpMethod.Get, $"{Api}/documents/{docId}", token: tokens[role]);
            Expect(role, "reads a document it did not create", HttpStatusCode.Forbidden, read);
            var (edit, _) = await client.SendAsync(HttpMethod.Put, $"{Api}/documents/{docId}", new { title = "tampered" }, tokens[role]);
            Expect(role, "edits a draft it did not create", HttpStatusCode.Forbidden, edit);
            using var file = await client.GetRawAsync($"{Api}/files/{fileId}", tokens[role]);
            Expect(role, "downloads another person's uploaded file by id", HttpStatusCode.Forbidden, file.StatusCode);
        }
        foreach (var role in new[] { RoleTemplates.EducationManager, RoleTemplates.QualityManager })
        {
            var (edit, _) = await client.SendAsync(HttpMethod.Put, $"{Api}/documents/{docId}", new { title = "tampered" }, tokens[role]);
            Expect(role, "edits a draft it did not create (view-only role)", HttpStatusCode.Forbidden, edit);
            var (submit, _) = await client.SendAsync(HttpMethod.Post, $"{Api}/documents/{docId}/submit", new { }, tokens[role]);
            Expect(role, "submits a draft it did not create (view-only role)", HttpStatusCode.Forbidden, submit);
            var (approve, _) = await client.SendAsync(HttpMethod.Post, $"{Api}/documents/{docId}/approve", new { twoFactorCode = "000000" }, tokens[role]);
            Expect(role, "approves a document", HttpStatusCode.Forbidden, approve);
        }
        var (random, _) = await client.SendAsync(HttpMethod.Get, $"{Api}/documents/{Guid.NewGuid()}", token: officer);
        Expect(RoleTemplates.CertificatesOfficer, "guessed document id", HttpStatusCode.NotFound, random);
        using (var guessedFile = await client.GetRawAsync($"{Api}/files/{Guid.NewGuid()}", officer))
            Expect(RoleTemplates.CertificatesOfficer, "guessed file id", HttpStatusCode.NotFound, guessedFile.StatusCode);
        using (var anonFile = await client.GetRawAsync($"{Api}/files/{fileId}", null))
            Expect("anonymous", "downloads a file by id without a token", HttpStatusCode.Unauthorized, anonFile.StatusCode);

        // Separation of duties: a preparer never approves. The top role is the one exception, by the owner's decision:
        // the executive director is closed out of nothing, so it may prepare and approve the same record.
        var (preparerApprove, _) = await client.SendAsync(HttpMethod.Post, $"{Api}/documents/{docId}/approve", new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, officer);
        Expect(RoleTemplates.CertificatesOfficer, "approves the document it prepared", HttpStatusCode.Forbidden, preparerApprove);
        var (ceoDraft, _) = await client.SendAsync(HttpMethod.Post, $"{Api}/documents", new { kind = "InternalAudit", facilityId, sourceFileId = fileId }, tokens[RoleTemplates.Ceo]);
        Expect(RoleTemplates.Ceo, "prepares a document (the top role may prepare and approve)", HttpStatusCode.OK, ceoDraft);

        // 3. National ID: only roles holding people.view_sensitive can reveal it; the plain person record never carries it.
        var (_, people) = await client.SendAsync(HttpMethod.Get, $"{Api}/people?pageSize=1", token: tokens[RoleTemplates.EducationManager]);
        var personId = people["data"]!["items"]![0]!["id"]!.GetValue<string>();
        var (_, person) = await client.SendAsync(HttpMethod.Get, $"{Api}/people/{personId}", token: tokens[RoleTemplates.EducationManager]);
        Record(RoleTemplates.EducationManager, "person record has no full national ID", "no 14-digit number", "checked",
            !System.Text.RegularExpressions.Regex.IsMatch(person.ToJsonString(), @"\d{14}"));
        foreach (var (role, _, _) in Accounts)
        {
            var (reveal, _) = await client.SendAsync(HttpMethod.Post, $"{Api}/people/{personId}/reveal", new { }, tokens[role]);
            // The officer's template holds the permission but the dev seed denies it to that one account: per-user denial must win.
            var allowed = RoleTemplates.PermissionsOf(role).Contains(Permissions.PeopleViewSensitive) && role != RoleTemplates.CertificatesOfficer;
            Expect(role, role == RoleTemplates.CertificatesOfficer ? "reveals a national ID (template allows, per-user denial in seed)" : "reveals a national ID (audited)",
                allowed ? HttpStatusCode.OK : HttpStatusCode.Forbidden, reveal);
        }
        var (_, auditAfter) = await client.SendAsync(HttpMethod.Get, $"{Api}/audit?entityId={personId}&pageSize=50", token: tokens[RoleTemplates.QualityManager]);
        Record("quality_manager", "reveals leave SensitiveDataRevealed audit entries", ">= 2", "checked", auditAfter.ToJsonString().Split("SensitiveDataRevealed").Length - 1 >= 2);

        // 4. Withdrawn: the public page says so, and the staff file stays closed to the public.
        await client.SendAsync(HttpMethod.Post, $"{Api}/documents/{docId}/submit", new { }, officer);
        var (_, issued) = await client.SendAsync(HttpMethod.Post, $"{Api}/documents/{docId}/approve", new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, tokens[RoleTemplates.Ceo]);
        var code = issued["data"]!["verifyCode"]!.GetValue<string>();
        var (_, validPage) = await client.SendAsync(HttpMethod.Get, $"{Api}/public/documents/{code}");
        Record("anonymous", "issued document public page", "Valid", validPage["data"]!["status"]!.GetValue<string>(), validPage["data"]!["status"]!.GetValue<string>() == "Valid");
        await client.SendAsync(HttpMethod.Post, $"{Api}/documents/{docId}/withdraw", new { reason = "matrix", twoFactorCode = CertificateLifecycleTests.CeoCode() }, tokens[RoleTemplates.Ceo]);
        var (_, withdrawnPage) = await client.SendAsync(HttpMethod.Get, $"{Api}/public/documents/{code}");
        Record("anonymous", "withdrawn document public page", "Withdrawn", withdrawnPage["data"]!["status"]!.GetValue<string>(), withdrawnPage["data"]!["status"]!.GetValue<string>() == "Withdrawn");
        using (var withdrawnFile = await client.GetRawAsync($"{Api}/files/{fileId}", null))
            Expect("anonymous", "withdrawn document's file without a token", HttpStatusCode.Unauthorized, withdrawnFile.StatusCode);
        var (withdrawAgain, _) = await client.SendAsync(HttpMethod.Post, $"{Api}/documents/{docId}/approve", new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, tokens[RoleTemplates.Ceo]);
        ExpectAny(RoleTemplates.Ceo, "re-approves a withdrawn document", "409", withdrawAgain, HttpStatusCode.Conflict);

        // 5. Demotion and deactivation take effect on the very next request.
        var (_, users) = await client.SendAsync(HttpMethod.Get, $"{Api}/users?role=education_manager&isActive=true&pageSize=1", token: tokens[RoleTemplates.Ceo]);
        var victimId = users["data"]!["items"]![0]!["id"]!.GetValue<string>();
        var (victimToken, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (_, victimMe) = await client.SendAsync(HttpMethod.Get, $"{Api}/auth/me", token: victimToken);
        var victim = victimMe["data"]!["id"]!.GetValue<string>();
        var (before, _) = await client.SendAsync(HttpMethod.Get, $"{Api}/documents", token: victimToken);
        Expect(RoleTemplates.EducationManager, "before demotion: reads documents", HttpStatusCode.OK, before);
        var (demote, _) = await client.SendAsync(HttpMethod.Put, $"{Api}/users/{victim}",
            new { fullName = "Head of Education", role = "editor", preferredLanguage = "ar", isActive = true }, tokens[RoleTemplates.Ceo]);
        Expect(RoleTemplates.Ceo, "demotes a user to editor", HttpStatusCode.OK, demote);
        var (afterDemote, _) = await client.SendAsync(HttpMethod.Get, $"{Api}/documents", token: victimToken);
        Expect(RoleTemplates.EducationManager, "after demotion: old token reads documents (same request)", HttpStatusCode.Forbidden, afterDemote);
        var (promote, _) = await client.SendAsync(HttpMethod.Put, $"{Api}/users/{victim}",
            new { fullName = "Head of Education", role = "education_manager", preferredLanguage = "ar", isActive = true }, tokens[RoleTemplates.Ceo]);
        var (back, _) = await client.SendAsync(HttpMethod.Get, $"{Api}/documents", token: victimToken);
        Expect(RoleTemplates.EducationManager, "restored role works again on the same token", HttpStatusCode.OK, back);
        var (deactivate, _) = await client.SendAsync(HttpMethod.Put, $"{Api}/users/{victim}",
            new { fullName = "Head of Education", role = "education_manager", preferredLanguage = "ar", isActive = false }, tokens[RoleTemplates.Ceo]);
        Expect(RoleTemplates.Ceo, "deactivates a user", HttpStatusCode.OK, deactivate);
        var (afterDeactivate, _) = await client.SendAsync(HttpMethod.Get, $"{Api}/documents", token: victimToken);
        var (afterDeactivateMe, _) = await client.SendAsync(HttpMethod.Get, $"{Api}/auth/me", token: victimToken);
        ExpectAny(RoleTemplates.EducationManager, "after deactivation: old token reads documents", "401 or 403", afterDeactivate, HttpStatusCode.Unauthorized, HttpStatusCode.Forbidden);
        ExpectAny(RoleTemplates.EducationManager, "after deactivation: old token on /auth/me", "401 or 403", afterDeactivateMe, HttpStatusCode.Unauthorized, HttpStatusCode.Forbidden);
        var (relogin, _) = await client.SendAsync(HttpMethod.Post, $"{Api}/auth/login", new { email = "education@dev.aiaetar.local", password = Password });
        Record(RoleTemplates.EducationManager, "after deactivation: signs in again", "not 200", ((int)relogin).ToString(), relogin != HttpStatusCode.OK);

        var sb = new StringBuilder("| Role | Check | Expected | Actual | Result |\n|---|---|---|---|---|\n");
        foreach (var r in Rows)
            sb.Append($"| {r.Role} | {r.Check} | {r.Expected} | {r.Actual} | {(r.Pass ? "pass" : "FAIL")} |\n");
        if (Environment.GetEnvironmentVariable("ROLE_MATRIX_OUT") is { Length: > 0 } path)
            File.WriteAllText(path, sb.ToString());

        Rows.Where(r => !r.Pass).Should().BeEmpty(because: sb.ToString());
    }

    private const string Password = "Aiaetar-Dev-2026";
}
