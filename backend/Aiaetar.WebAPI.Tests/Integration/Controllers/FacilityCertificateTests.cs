using System.Net;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// R1b: the organisation templates now have a facility holder, so the 11 templates that were waiting are live.
public class FacilityCertificateTests
{
    private const string Certificates = "/api/v1/certificates";
    private const string Facilities = "/api/v1/facilities";

    private static async Task<string> SeededFacilityAsync(HttpClient client, string token, string search = "red sea") =>
        (await client.SendAsync(HttpMethod.Get, $"{Facilities}?search={Uri.EscapeDataString(search)}", token: token)) is var (_, body)
            ? body["data"]!["items"]![0]!["id"]!.GetValue<string>()
            : throw new InvalidOperationException("no facility");

    [Fact]
    public async Task Drafting_an_organisation_certificate_takes_the_facility_names_as_the_holder()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var facilityId = await SeededFacilityAsync(client, officer);

        var (status, draft) = await client.SendAsync(HttpMethod.Post, Certificates, new
        {
            templateCode = "ORG",
            facilityId,
            fields = new Dictionary<string, string> { ["scope"] = "Hotel operations", ["sites"] = "Hurghada resort" },
            eligibilityConfirmed = true,
        }, officer);

        status.Should().Be(HttpStatusCode.Created);
        draft["data"]!["holderType"]!.GetValue<string>().Should().Be("Facility");
        draft["data"]!["facilityId"]!.GetValue<string>().Should().Be(facilityId);
        draft["data"]!["personId"]!.Should().BeNull();
        draft["data"]!["versions"]![0]!["holderName"]!.GetValue<string>().Should().Be("Red Sea Hospitality Group");
        draft["data"]!["versions"]![0]!["holderNameAr"]!.GetValue<string>().Should().Be("مجموعة البحر الأحمر للضيافة");
    }

    // A facility has no person to email: that must not stop its PDF, and its name finds it in the register.
    [Theory]
    [InlineData("FQA", "مشروع مجموعة البحر الأحمر للضيافة")]
    [InlineData("FQE", "Project: Red Sea Hospitality Group")]
    public async Task An_approved_facility_certificate_gets_its_pdf(string templateCode, string printedName)
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var facilityId = await SeededFacilityAsync(client, officer);

        // Fields at their longest: together they are longer than the history's note.
        var (_, draft) = await client.SendAsync(HttpMethod.Post, Certificates, new
        {
            templateCode,
            facilityId,
            fields = new[] { "company", "field", "standard", "scope", "reviewer", "reviewerTitle", "reviewerLicense" }.ToDictionary(f => f, _ => new string('x', 500)),
            eligibilityConfirmed = true,
        }, officer);
        var id = draft["data"]!["id"]!.GetValue<string>();
        await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/submit", token: officer);
        await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        await factory.RenderPendingPdfsAsync();

        var pdf = await client.GetRawAsync($"{Certificates}/{id}/pdf", officer);
        var (_, found) = await client.SendAsync(HttpMethod.Get, $"{Certificates}?search=red%20sea", token: officer);

        draft["data"]!["events"]![0]!["note"]!.GetValue<string>().Length.Should().Be(1000);
        pdf.StatusCode.Should().Be(HttpStatusCode.OK);
        WebUtility.HtmlDecode(factory.PdfRenderer.LastHtml).Should().Contain($"<div class=\"project\">{printedName}</div>");
        found["data"]!["items"]!.AsArray().Should().Contain(c => c!["id"]!.GetValue<string>() == id);
    }

    [Fact]
    public async Task Each_template_refuses_the_holder_kind_it_is_not_issued_to()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var facilityId = await SeededFacilityAsync(client, officer);
        var (_, people) = await client.SendAsync(HttpMethod.Get, "/api/v1/people?role=Staff&pageSize=1", token: officer);
        var personId = people["data"]!["items"]![0]!["id"]!.GetValue<string>();

        var (facilityOnPersonTemplate, facilityBody) = await client.SendAsync(HttpMethod.Post, Certificates, new
        {
            templateCode = "TRN",
            facilityId,
            eligibilityConfirmed = true,
        }, officer);

        var (personOnFacilityTemplate, personBody) = await client.SendAsync(HttpMethod.Post, Certificates, new
        {
            templateCode = "ORG",
            personId,
            fields = new Dictionary<string, string> { ["scope"] = "x", ["sites"] = "y" },
            eligibilityConfirmed = true,
        }, officer);

        facilityOnPersonTemplate.Should().Be(HttpStatusCode.BadRequest);
        facilityBody.ErrorCode().Should().Be("Certificates.HolderKindMismatch");
        personOnFacilityTemplate.Should().Be(HttpStatusCode.BadRequest);
        personBody.ErrorCode().Should().Be("Certificates.HolderKindMismatch");
    }

    [Fact]
    public async Task A_retired_facility_cannot_hold_a_new_certificate()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();

        var (_, created) = await client.SendAsync(HttpMethod.Post, Facilities, new
        {
            name = "Suez Marine Services",
            commercialRegister = "CR-2026-55501",
            activity = "Marine services",
        }, ceo);
        var facilityId = created["data"]!["id"]!.GetValue<string>();
        await client.SendAsync(HttpMethod.Post, $"{Facilities}/{facilityId}/deactivate", new { }, ceo);

        var (status, body) = await client.SendAsync(HttpMethod.Post, Certificates, new
        {
            templateCode = "QMS",
            facilityId,
            fields = new Dictionary<string, string> { ["scope"] = "Marine services" },
            eligibilityConfirmed = true,
        }, officer);

        status.Should().Be(HttpStatusCode.BadRequest);
        body.ErrorCode().Should().Be("Certificates.FacilityInactive");
    }

    [Fact]
    public async Task The_eleven_templates_that_were_waiting_are_now_active()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");

        var (_, templates) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/templates", token: officer);
        var byCode = templates["data"]!.AsArray().ToDictionary(t => t!["typeCode"]!.GetValue<string>());

        foreach (var code in new[] { "IMS", "ORG", "EXC", "QMS", "EMS", "OHS", "FSMS", "HACCP", "QSE", "PAR", "QSA" })
            byCode[code]!["isActive"]!.GetValue<bool>().Should().BeTrue($"{code} is an R1b template");

        byCode["ORG"]!["holderKind"]!.GetValue<string>().Should().Be("Facility");
        byCode["IMS"]!["holderKind"]!.GetValue<string>().Should().Be("Both");
    }

    // The design is made outside: its QR comes from the draft, both languages are uploaded, and the public page
    // answers with the two signed files only after approval.
    [Fact]
    public async Task A_certificate_uploaded_in_two_languages_is_signed_and_verified_by_the_code_already_printed_on_it()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var facilityId = await SeededFacilityAsync(client, officer);
        const string code = "7K2M9QX4TB";
        object Draft(string verifyCode) => new
        {
            templateCode = "ORG",
            facilityId,
            fields = new Dictionary<string, string> { ["scope"] = "Hotel operations", ["sites"] = "Hurghada resort" },
            eligibilityConfirmed = true,
            verifyCode,
        };
        async Task<string> UploadAsync(byte[] file, string name) =>
            (await client.SendFormAsync($"{Certificates}/files", new Dictionary<string, string>(), file, name, officer)).Body["data"]!["id"]!.GetValue<string>();

        var (malformed, _) = await client.SendAsync(HttpMethod.Post, Certificates, Draft("ILOU"), officer);
        var (_, draft) = await client.SendAsync(HttpMethod.Post, Certificates, Draft(code.ToLowerInvariant()), officer);
        var (taken, takenBody) = await client.SendAsync(HttpMethod.Post, Certificates, Draft(code), officer);
        var id = draft["data"]!["id"]!.GetValue<string>();
        var (_, early) = await client.SendAsync(HttpMethod.Get, $"/api/v1/public/verify/{code}");

        var english = await factory.PdfRenderer.RenderAsync("<p>English</p>", TestContext.Current.CancellationToken);
        var (image, imageBody) = await client.SendAsync(HttpMethod.Put, $"{Certificates}/{id}/files", new { sourceFileId = await UploadAsync(SampleFiles.Png, "scan.png") }, officer);
        await client.SendAsync(HttpMethod.Put, $"{Certificates}/{id}/files", new { sourceFileArId = await UploadAsync(english, "ar.pdf") }, officer);
        var (_, ready) = await client.SendAsync(HttpMethod.Put, $"{Certificates}/{id}/files", new { sourceFileId = await UploadAsync(english, "en.pdf") }, officer);
        await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/submit", token: officer);
        var (late, _) = await client.SendAsync(HttpMethod.Put, $"{Certificates}/{id}/files", new { sourceFileId = Guid.NewGuid() }, officer);
        await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        await factory.RenderPendingPdfsAsync();

        var (_, verified) = await client.SendAsync(HttpMethod.Get, $"/api/v1/public/verify/{code}");
        var arabicPdf = await (await client.GetRawAsync($"/api/v1/public/verify/{code}/pdf")).Content.ReadAsByteArrayAsync(TestContext.Current.CancellationToken);
        var englishPdf = await (await client.GetRawAsync($"/api/v1/public/verify/{code}/pdf?lang=en")).Content.ReadAsByteArrayAsync(TestContext.Current.CancellationToken);
        var (_, byFile) = await client.SendFormAsync("/api/v1/public/verify/pdf", new Dictionary<string, string>(), englishPdf, "en.pdf");
        var (noFiles, noFilesBody) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/corrections",
            new { reason = "Typo", supportingDocumentFileId = await UploadAsync(SampleFiles.Pdf, "memo.pdf"), sourceFileId = await UploadAsync(english, "en2.pdf") }, officer);

        malformed.Should().Be(HttpStatusCode.UnprocessableEntity);
        draft["data"]!["verifyCode"]!.GetValue<string>().Should().Be(code);
        taken.Should().Be(HttpStatusCode.Conflict);
        takenBody.ErrorCode().Should().Be("Certificates.CodeTaken");
        early["data"]!["status"]!.GetValue<string>().Should().Be("NotFound", "a draft's code says nothing in public");
        image.Should().Be(HttpStatusCode.BadRequest);
        imageBody.ErrorCode().Should().Be("Certificates.FileUnusable");
        ready["data"]!["versions"]![0]!["sourceFileArId"].Should().NotBeNull("the second language does not remove the first");
        late.Should().Be(HttpStatusCode.Conflict);
        verified["data"]!["status"]!.GetValue<string>().Should().Be("Valid");
        verified["data"]!["certificate"]!["pdfEnUrl"]!.GetValue<string>().Should().EndWith($"/{code}/pdf?lang=en");
        System.Text.Encoding.Latin1.GetString(arabicPdf).Should().Contain("ETSI.CAdES.detached");
        System.Text.Encoding.Latin1.GetString(englishPdf).Should().Contain("ETSI.CAdES.detached");
        englishPdf.Should().NotEqual(arabicPdf);
        byFile["data"]!["status"]!.GetValue<string>().Should().Be("Valid", "either file proves the certificate");
        noFiles.Should().Be(HttpStatusCode.BadRequest);
        noFilesBody.ErrorCode().Should().Be("Certificates.CorrectedFileRequired");
    }
}
