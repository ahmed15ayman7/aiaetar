using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.WebAPI.Tests.Common;

using static Aiaetar.WebAPI.Tests.Integration.Controllers.CertificateLifecycleTests;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class VerificationTests
{
    private const string Verify = "/api/v1/public/verify";
    private const string Certificates = "/api/v1/certificates";

    [Fact]
    public async Task The_qr_code_shows_a_valid_certificate_with_its_files_and_nothing_private()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, officer, id, code, _) = await IssuedQualificationAsync(factory, client);

        var (status, body) = await client.SendAsync(HttpMethod.Get, $"{Verify}/{code}");
        var (_, arabic) = await client.SendAsync(HttpMethod.Get, $"{Verify}/{code}", headers: new Dictionary<string, string> { ["Accept-Language"] = "ar" });
        using var pdf = await client.GetRawAsync($"{Verify}/{code}/pdf");
        using var preview = await client.GetRawAsync($"{Verify}/{code}/preview");
        var (_, log) = await client.SendAsync(HttpMethod.Get, $"/api/v1/verification/attempts?certificateId={id}", token: ceo);

        status.Should().Be(HttpStatusCode.OK);
        body["data"]!["status"]!.GetValue<string>().Should().Be("Valid");
        var certificate = body["data"]!["certificate"]!;
        certificate["serial"]!.GetValue<string>().Should().StartWith("QLF-004-");
        certificate["title"]!.GetValue<string>().Should().Be("Professional Qualification Certificate");
        certificate["pdfUrl"]!.GetValue<string>().Should().StartWith("http").And.EndWith($"{Verify}/{code}/pdf");
        certificate["linkedInUrl"]!.GetValue<string>().Should().Contain("startTask=CERTIFICATION_NAME").And.Contain("certId=QLF-004-");
        body.ToJsonString().Should().NotContainAny("idNumber", "phone", "nationalId");
        arabic["data"]!["certificate"]!["title"]!.GetValue<string>().Should().Be("شهادة التأهيل المهني");
        pdf.StatusCode.Should().Be(HttpStatusCode.OK);
        pdf.Content.Headers.ContentType!.MediaType.Should().Be("application/pdf");
        // The same URL is printed on the certificate: it must always download, never open in a viewer.
        pdf.Content.Headers.ContentDisposition!.DispositionType.Should().Be("attachment");
        pdf.Content.Headers.ContentDisposition!.FileName.Should().StartWith("AIAETAR-QLF-004-").And.EndWith(".pdf");
        preview.Content.Headers.ContentType!.MediaType.Should().Be("image/png");
        preview.Headers.GetValues("X-Robots-Tag").Should().ContainSingle().Which.Should().Contain("noindex");
        factory.PdfRenderer.LastPreviewHtml.Should().Contain("نسخة عرض");
        log["data"]!["items"]!.AsArray().Should().Contain(a => a!["method"]!.GetValue<string>() == "Code" && a["ipMasked"]!.GetValue<string>() == "10.1.2.0");
    }

    [Fact]
    public async Task The_log_names_each_checked_certificate_and_the_chart_counts_the_most_checked()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _, id, code, _) = await IssuedQualificationAsync(factory, client);
        for (var i = 0; i < 3; i++)
            await client.SendAsync(HttpMethod.Get, $"{Verify}/{code}");
        var today = DateTime.UtcNow.ToString("yyyy-MM-dd");

        var (_, log) = await client.SendAsync(HttpMethod.Get, $"/api/v1/verification/attempts?certificateId={id}", token: ceo);
        var (status, top) = await client.SendAsync(HttpMethod.Get, $"/api/v1/verification/most-verified?from={today}&to={today}", token: ceo);
        var (badRange, _) = await client.SendAsync(HttpMethod.Get, "/api/v1/verification/most-verified?from=2027-02-01&to=2027-01-01", token: ceo);

        var row = log["data"]!["items"]!.AsArray()[0]!;
        row["certificateSerial"]!.GetValue<string>().Should().StartWith("QLF-004-");
        row["holderName"]!.GetValue<string>().Should().NotBeNullOrWhiteSpace();
        status.Should().Be(HttpStatusCode.OK);
        var first = top["data"]!.AsArray()[0]!;
        first["certificateId"]!.GetValue<string>().Should().Be(id);
        first["count"]!.GetValue<int>().Should().Be(3);
        first["serial"]!.GetValue<string>().Should().StartWith("QLF-004-");
        badRange.Should().Be(HttpStatusCode.UnprocessableEntity);
    }

    [Fact]
    public async Task Revocation_shows_at_once_despite_the_cache_and_hides_the_reason_and_the_files()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (_, officer, id, code, officerKey) = await IssuedQualificationAsync(factory, client);
        var (_, before) = await client.SendAsync(HttpMethod.Get, $"{Verify}/{code}"); // now cached

        await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/revoke",
            new { reason = "MaterialError", note = "Internal: wrong program", twoFactorCode = Totp.Now(officerKey) }, officer);
        var (_, after) = await client.SendAsync(HttpMethod.Get, $"{Verify}/{code}");
        using var pdf = await client.GetRawAsync($"{Verify}/{code}/pdf");

        before["data"]!["status"]!.GetValue<string>().Should().Be("Valid");
        after["data"]!["status"]!.GetValue<string>().Should().Be("Revoked");
        var certificate = after["data"]!["certificate"]!;
        certificate["revokedAt"].Should().NotBeNull();
        certificate["pdfUrl"].Should().BeNull();
        certificate["previewUrl"].Should().BeNull();
        certificate["issuedAt"].Should().BeNull();
        after.ToJsonString().Should().NotContain("MaterialError").And.NotContain("wrong program");
        pdf.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task A_revoked_certificate_can_be_deleted_and_its_QR_still_says_revoked()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (_, officer, id, code, officerKey) = await IssuedQualificationAsync(factory, client);
        var (issuedDelete, _) = await client.SendAsync(HttpMethod.Delete, $"{Certificates}/{id}", token: officer);
        await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/revoke",
            new { reason = "MaterialError", note = "Wrong program", twoFactorCode = Totp.Now(officerKey) }, officer);

        var (deleted, _) = await client.SendAsync(HttpMethod.Delete, $"{Certificates}/{id}", token: officer);
        var (gone, _) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/{id}", token: officer);
        var (_, verified) = await client.SendAsync(HttpMethod.Get, $"{Verify}/{code}");

        issuedDelete.Should().Be(HttpStatusCode.Conflict, "an issued certificate is never deleted");
        deleted.Should().Be(HttpStatusCode.OK);
        gone.Should().Be(HttpStatusCode.NotFound);
        verified["data"]!["status"]!.GetValue<string>().Should().Be("Revoked");
    }

    [Fact]
    public async Task Expired_and_suspended_certificates_say_so()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var expired = await SeededCodeAsync(client, ceo, "Expired");
        var suspended = await SeededCodeAsync(client, ceo, "Suspended");
        var (_, expiredBody) = await client.SendAsync(HttpMethod.Get, $"{Verify}/{expired}");
        var (_, suspendedBody) = await client.SendAsync(HttpMethod.Get, $"{Verify}/{suspended}");
        using var suspendedPreview = await client.GetRawAsync($"{Verify}/{suspended}/preview");

        expiredBody["data"]!["status"]!.GetValue<string>().Should().Be("Expired");
        expiredBody["data"]!["certificate"]!["expiresAt"].Should().NotBeNull();
        expiredBody["data"]!["certificate"]!["linkedInUrl"].Should().BeNull();
        suspendedBody["data"]!["status"]!.GetValue<string>().Should().Be("Suspended");
        suspendedBody["data"]!["certificate"]!["suspendedAt"].Should().NotBeNull();
        suspendedPreview.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task An_unknown_code_is_not_found_and_typed_lookalike_letters_are_forgiven()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (_, _, _, code, _) = await IssuedQualificationAsync(factory, client);

        var (_, unknown) = await client.SendAsync(HttpMethod.Get, $"{Verify}/ZZZZZZZZZZ");
        var (_, garbage) = await client.SendAsync(HttpMethod.Get, $"{Verify}/{Uri.EscapeDataString("<script>")}");
        var typed = code.ToLowerInvariant().Replace('0', 'o').Replace('1', 'l');
        var (_, lookalike) = await client.SendAsync(HttpMethod.Get, $"{Verify}/{typed[..5]}-{typed[5..]}");

        unknown["data"]!["status"]!.GetValue<string>().Should().Be("NotFound");
        unknown["data"]!["certificate"].Should().BeNull();
        garbage["data"]!["status"]!.GetValue<string>().Should().Be("NotFound");
        lookalike["data"]!["status"]!.GetValue<string>().Should().Be("Valid");
    }

    [Fact]
    public async Task A_serial_needs_the_right_first_name_in_either_language()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _, id, code, _) = await IssuedQualificationAsync(factory, client);
        var (_, details) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/{id}", token: ceo);
        var serial = details["data"]!["serial"]!.GetValue<string>();
        var version = details["data"]!["versions"]![0]!;
        var english = version["holderName"]!.GetValue<string>().Split(' ')[0];
        var arabic = version["holderNameAr"]?.GetValue<string>().Split(' ')[0];

        var (_, byEnglish) = await Search(client, new { serial = serial.ToLowerInvariant(), firstName = english.ToUpperInvariant() });
        var (_, wrongName) = await Search(client, new { serial, firstName = "Nobody" });
        var (_, unknown) = await Search(client, new { serial = "QLF-004-2026-99999", firstName = english });
        var (both, _) = await Search(client, new { serial, idNumber = "29506152101238", firstName = english });
        var (_, log) = await client.SendAsync(HttpMethod.Get, $"/api/v1/verification/attempts?certificateId={id}&result=NotFound", token: ceo);

        byEnglish["data"]!["results"]![0]!["status"]!.GetValue<string>().Should().Be("Valid");
        byEnglish["data"]!["results"]![0]!["certificate"]!["verifyCode"]!.GetValue<string>().Should().Be(code);
        if (arabic is not null)
        {
            var (_, byArabic) = await Search(client, new { serial, firstName = arabic.Replace('أ', 'ا').Replace('ة', 'ه') });
            byArabic["data"]!["results"]!.AsArray().Should().ContainSingle();
        }

        wrongName["data"]!["results"]!.AsArray().Should().BeEmpty();
        unknown["data"]!["results"]!.AsArray().Should().BeEmpty();
        both.Should().Be(HttpStatusCode.UnprocessableEntity);
        log["data"]!["items"]!.AsArray().Should().Contain(a => a!["nameMismatch"]!.GetValue<bool>());
    }

    [Fact]
    public async Task An_id_number_lists_only_valid_certificates_and_never_echoes_the_number()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, person) = await client.SendAsync(HttpMethod.Post, "/api/v1/people", new
        {
            fullName = "Omar Khaled Farhat",
            fullNameAr = "عمر خالد فرحات",
            idDocumentType = "NationalId",
            idNumber = "29506152101238",
            nationality = "EG",
            phone = "0100 555 4433",
            email = "omar.farhat@example.com",
            roles = new[] { new { role = "Trainee" } },
        }, education);
        var personId = person["data"]!["id"]!.GetValue<string>();
        var ids = new List<string>();
        foreach (var field in new[] { "Front Office", "Housekeeping" })
        {
            var (_, draft) = await client.SendAsync(HttpMethod.Post, Certificates,
                new { templateCode = "QLF", personId, fields = new Dictionary<string, string> { ["field"] = field }, eligibilityConfirmed = true }, officer);
            ids.Add(draft["data"]!["id"]!.GetValue<string>());
            await client.SendAsync(HttpMethod.Post, $"{Certificates}/{ids[^1]}/submit", token: officer);
        }

        // One 2FA code approves both (a code can't be used twice).
        await client.SendAsync(HttpMethod.Post, $"{Certificates}/bulk-approve", new { certificateIds = ids, twoFactorCode = CeoCode() }, ceo);

        var (_, found) = await Search(client, new { idNumber = "2950 6152 1012 38", firstName = "عمر" });
        var (_, wrongName) = await Search(client, new { idNumber = "29506152101238", firstName = "Ali" });
        var (_, unknown) = await Search(client, new { idNumber = "29001011234514", firstName = "Omar" });

        found["data"]!["results"]!.AsArray().Should().HaveCount(2).And.OnlyContain(r => r!["status"]!.GetValue<string>() == "Valid");
        found.ToJsonString().Should().NotContain("29506152101238").And.NotContain("2950");
        wrongName["data"]!["results"]!.AsArray().Should().BeEmpty();
        unknown["data"]!["results"]!.AsArray().Should().BeEmpty();
    }

    [Fact]
    public async Task An_uploaded_pdf_is_matched_by_its_fingerprint_and_an_old_version_says_so()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, officer, id, _, _) = await IssuedQualificationAsync(factory, client);
        var original = await DownloadAsync(client, $"{Certificates}/{id}/pdf", officer);

        var (_, current) = await client.SendFormAsync($"{Verify}/pdf", new Dictionary<string, string>(), original, "cert.pdf");
        var documentId = await UploadDocumentAsync(client, officer);
        await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/corrections",
            new { holderNameAr = "اسم مصحح", reason = "Arabic name typo", supportingDocumentFileId = documentId }, officer);
        await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);
        await factory.RenderPendingPdfsAsync();
        var (_, older) = await client.SendFormAsync($"{Verify}/pdf", new Dictionary<string, string>(), original, "cert.pdf");
        var (_, forged) = await client.SendFormAsync($"{Verify}/pdf", new Dictionary<string, string>(), [.. original, 0x0A], "cert.pdf");

        current["data"]!["status"]!.GetValue<string>().Should().Be("Valid");
        older["data"]!["status"]!.GetValue<string>().Should().Be("OlderVersion");
        older["data"]!["certificate"]!["verifyUrl"]!.GetValue<string>().Should().Contain("/verify/");
        older["data"]!["certificate"]!["pdfUrl"].Should().BeNull();
        forged["data"]!["status"]!.GetValue<string>().Should().Be("NotFound");
    }

    [Fact]
    public async Task Repeated_failures_from_one_ip_require_the_human_check()
    {
        await using var factory = new ApiFactory();
        factory.Turnstile.IsEnabled = true;
        var client = factory.CreateClient();
        var guesser = new Dictionary<string, string> { [ApiFactory.TestIpHeader] = "203.0.113.7" };
        var other = new Dictionary<string, string> { [ApiFactory.TestIpHeader] = "198.51.100.9" };

        for (var i = 0; i < 5; i++)
            await client.SendAsync(HttpMethod.Get, $"{Verify}/ZZZZZZZZZ{i}", headers: guesser);
        var (blocked, blockedBody) = await client.SendAsync(HttpMethod.Get, $"{Verify}/ZZZZZZZZZZ", headers: guesser);
        var (badToken, badTokenBody) = await client.SendAsync(HttpMethod.Get, $"{Verify}/ZZZZZZZZZZ",
            headers: new Dictionary<string, string>(guesser) { ["X-Turnstile-Token"] = "forged" });
        var (passed, _) = await client.SendAsync(HttpMethod.Get, $"{Verify}/ZZZZZZZZZZ",
            headers: new Dictionary<string, string>(guesser) { ["X-Turnstile-Token"] = FakeTurnstileVerifier.PassingToken });
        var (afterPass, _) = await client.SendAsync(HttpMethod.Get, $"{Verify}/ZZZZZZZZZZ", headers: guesser);
        var (otherIp, _) = await client.SendAsync(HttpMethod.Get, $"{Verify}/ZZZZZZZZZZ", headers: other);

        blocked.Should().Be((HttpStatusCode)428);
        blockedBody.ErrorCode().Should().Be("Verification.ChallengeRequired");
        badToken.Should().Be(HttpStatusCode.BadRequest);
        badTokenBody.ErrorCode().Should().Be("Verification.ChallengeFailed");
        passed.Should().Be(HttpStatusCode.OK);
        afterPass.Should().Be(HttpStatusCode.OK, "passing the check starts the count again");
        otherIp.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task A_report_reaches_quality_with_its_file_and_is_closed_once()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (quality, _) = await SignInWithTwoFactorAsync(client, "quality@dev.aiaetar.local");
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var form = new Dictionary<string, string>
        {
            ["name"] = "Mona Adel",
            ["organization"] = "Red Sea Resorts HR",
            ["email"] = "hr@example.com",
            ["note"] = "This number doesn't verify.",
            ["triedValue"] = "TRN-001-2026-77777",
        };

        var (badEmail, _) = await client.SendFormAsync($"{Verify}/reports", new Dictionary<string, string>(form) { ["email"] = "not-an-email" });
        var (created, report) = await client.SendFormAsync($"{Verify}/reports", form, SampleFiles.Pdf, "received.pdf");
        var reportId = report["data"]!["id"]!.GetValue<string>();
        var (_, inbox) = await client.SendAsync(HttpMethod.Get, "/api/v1/verification/reports?status=New", token: quality);
        var (_, details) = await client.SendAsync(HttpMethod.Get, $"/api/v1/verification/reports/{reportId}", token: quality);
        using var file = await client.GetRawAsync($"/api/v1/files/{details["data"]!["fileId"]!.GetValue<string>()}", quality);
        var (officerList, _) = await client.SendAsync(HttpMethod.Get, "/api/v1/verification/reports", token: officer);
        var (reviewed, reviewedBody) = await client.SendAsync(HttpMethod.Post, $"/api/v1/verification/reports/{reportId}/review", new { note = "Forged; HR informed." }, quality);
        var (again, againBody) = await client.SendAsync(HttpMethod.Post, $"/api/v1/verification/reports/{reportId}/review", new { }, quality);

        badEmail.Should().Be(HttpStatusCode.UnprocessableEntity);
        created.Should().Be(HttpStatusCode.Created);
        inbox["data"]!["items"]!.AsArray().Should().Contain(r => r!["id"]!.GetValue<string>() == reportId && r["hasFile"]!.GetValue<bool>());
        details["data"]!["email"]!.GetValue<string>().Should().Be("hr@example.com");
        file.StatusCode.Should().Be(HttpStatusCode.OK);
        officerList.Should().Be(HttpStatusCode.Forbidden);
        reviewed.Should().Be(HttpStatusCode.OK);
        reviewedBody["data"]!["status"]!.GetValue<string>().Should().Be("Reviewed");
        again.Should().Be(HttpStatusCode.Conflict);
        againBody.ErrorCode().Should().Be("Verification.ReportAlreadyReviewed");
    }

    // A QLF certificate approved and rendered, with the tokens that made it and the officer's authenticator key.
    [Fact]
    public async Task Lost_certificate_requests_count_toward_the_human_check_whether_or_not_the_number_is_registered()
    {
        await using var factory = new ApiFactory();
        factory.Turnstile.IsEnabled = true;
        var client = factory.CreateClient();
        var (staff, _) = await client.LoginAsync("education@dev.aiaetar.local");
        const string registered = "29506152101238";
        await client.SendAsync(HttpMethod.Post, "/api/v1/people", new
        {
            fullName = "Omar Khaled Farhat", fullNameAr = "عمر خالد فرحات", idDocumentType = "NationalId", idNumber = registered,
            nationality = "EG", phone = "0100 555 4433", email = "omar.farhat@example.com", roles = new[] { new { role = "Trainee" } },
        }, staff);

        async Task<HttpStatusCode> ProbeAfterAsync(string ip, string candidate)
        {
            var headers = new Dictionary<string, string> { [ApiFactory.TestIpHeader] = ip };
            for (var i = 0; i < 4; i++)
                await client.SendAsync(HttpMethod.Post, "/api/v1/public/verify/lost-certificates", new { idNumber = $"2900101123{i:0000}" }, headers: headers);
            await client.SendAsync(HttpMethod.Post, "/api/v1/public/verify/lost-certificates", new { idNumber = candidate }, headers: headers);
            return (await client.SendAsync(HttpMethod.Post, "/api/v1/public/verify/lost-certificates", new { idNumber = "29001011239999" }, headers: headers)).Status;
        }

        // The next request must look the same either way, or it tells a guesser the number is on file.
        (await ProbeAfterAsync("203.0.113.10", registered)).Should().Be((HttpStatusCode)428);
        (await ProbeAfterAsync("203.0.113.11", "29001011234514")).Should().Be((HttpStatusCode)428);
    }

    private static async Task<(string Ceo, string Officer, string Id, string Code, string OfficerKey)> IssuedQualificationAsync(ApiFactory factory, HttpClient client)
    {
        var (officer, officerKey) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await SubmittedQualificationAsync(client, officer);
        var (_, approved) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);
        await factory.RenderPendingPdfsAsync();
        return (ceo, officer, id, approved["data"]!["verifyCode"]!.GetValue<string>(), officerKey);
    }

    private static async Task<string> SeededCodeAsync(HttpClient client, string token, string status)
    {
        var (_, list) = await client.SendAsync(HttpMethod.Get, $"{Certificates}?status={status}&pageSize=1", token: token);
        var id = list["data"]!["items"]![0]!["id"]!.GetValue<string>();
        var (_, details) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/{id}", token: token);
        return details["data"]!["verifyCode"]!.GetValue<string>();
    }

    private static Task<(HttpStatusCode Status, JsonNode Body)> Search(HttpClient client, object body) =>
        client.SendAsync(HttpMethod.Post, $"{Verify}/search", body);

    private static async Task<byte[]> DownloadAsync(HttpClient client, string url, string token)
    {
        using var response = await client.GetRawAsync(url, token);
        return await response.Content.ReadAsByteArrayAsync(TestContext.Current.CancellationToken);
    }
}
