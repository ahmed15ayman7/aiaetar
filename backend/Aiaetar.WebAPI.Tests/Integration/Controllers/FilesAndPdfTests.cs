using System.Net;
using System.Security.Cryptography;
using System.Text;

using Aiaetar.WebAPI.Helpers;
using Aiaetar.WebAPI.Tests.Common;

using static Aiaetar.WebAPI.Tests.Integration.Controllers.CertificateLifecycleTests;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class FilesAndPdfTests
{
    private const string Certificates = "/api/v1/certificates";

    [Fact]
    public async Task Approval_queues_the_pdf_and_the_job_stores_a_signed_copy_matching_its_fingerprint()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await SubmittedQualificationAsync(client, officer);
        var (_, approved) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);

        var (beforeJob, beforeBody) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/{id}/pdf", token: officer);
        await factory.RenderPendingPdfsAsync();
        var (_, details) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/{id}", token: officer);
        using var pdf = await client.GetRawAsync($"{Certificates}/{id}/pdf", officer);
        var bytes = await pdf.Content.ReadAsByteArrayAsync(TestContext.Current.CancellationToken);

        approved["data"]!["versions"]![0]!["pdfStatus"]!.GetValue<string>().Should().Be("Pending");
        beforeJob.Should().Be(HttpStatusCode.Conflict);
        beforeBody.ErrorCode().Should().Be("Certificates.PdfPending");
        var version = details["data"]!["versions"]![0]!;
        version["pdfStatus"]!.GetValue<string>().Should().Be("Rendered");
        pdf.StatusCode.Should().Be(HttpStatusCode.OK);
        pdf.Content.Headers.ContentType!.MediaType.Should().Be("application/pdf");
        Convert.ToHexStringLower(SHA256.HashData(bytes)).Should().Be(version["pdfSha256"]!.GetValue<string>());
        Encoding.Latin1.GetString(bytes).Should().Contain("/SubFilter/ETSI.CAdES.detached");
    }

    [Fact]
    public async Task The_printed_certificate_carries_the_serial_verify_link_wording_and_disclaimer()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await SubmittedQualificationAsync(client, officer, "Front Office <script>");
        var (_, approved) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);

        await factory.RenderPendingPdfsAsync();
        var html = factory.PdfRenderer.LastHtml!;

        html.Should().Contain(approved["data"]!["serial"]!.GetValue<string>());
        html.Should().Contain($"/verify/{approved["data"]!["verifyCode"]!.GetValue<string>()}");
        html.Should().Contain("قد استوفى متطلبات برنامج التأهيل المهني في مجال:");
        html.Should().Contain("Front Office &lt;script&gt;").And.NotContain("<script>");
        html.Should().Contain("ولا يُعد اعتمادًا حكوميًا أو شهادة مطابقة ISO");
    }

    [Fact]
    public async Task A_pdf_that_keeps_failing_stops_after_five_attempts_and_can_be_retried()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await SubmittedQualificationAsync(client, officer);
        await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);

        factory.PdfRenderer.Fail = true;
        for (var i = 0; i < 6; i++)
            await factory.RenderPendingPdfsAsync();
        var (failed, failedBody) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/{id}/pdf", token: officer);
        var (_, failedDetails) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/{id}", token: officer);
        var (byOfficer, _) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/pdf/retry", token: officer);
        var (retried, _) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/pdf/retry", token: ceo);
        factory.PdfRenderer.Fail = false;
        await factory.RenderPendingPdfsAsync();
        using var pdf = await client.GetRawAsync($"{Certificates}/{id}/pdf", officer);

        failed.Should().Be(HttpStatusCode.Conflict);
        failedBody.ErrorCode().Should().Be("Certificates.PdfFailed");
        failedDetails["data"]!["versions"]![0]!["pdfStatus"]!.GetValue<string>().Should().Be("Failed");
        byOfficer.Should().Be(HttpStatusCode.Forbidden);
        retried.Should().Be(HttpStatusCode.OK);
        pdf.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task A_correction_gets_its_own_pdf_and_the_older_version_keeps_its_own()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await SubmittedQualificationAsync(client, officer);
        await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);
        await factory.RenderPendingPdfsAsync();

        var documentId = await UploadDocumentAsync(client, officer);
        await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/corrections",
            new { holderNameAr = "اسم مصحح", reason = "Arabic name typo", supportingDocumentFileId = documentId }, officer);
        await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);
        await factory.RenderPendingPdfsAsync();
        var (_, details) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/{id}", token: officer);
        using var v1 = await client.GetRawAsync($"{Certificates}/{id}/pdf?version=1", officer);
        using var v2 = await client.GetRawAsync($"{Certificates}/{id}/pdf", officer);

        var versions = details["data"]!["versions"]!.AsArray();
        versions.Select(v => v!["pdfStatus"]!.GetValue<string>()).Should().Equal("Rendered", "Rendered");
        versions[1]!["supportingDocumentFileId"]!.GetValue<string>().Should().Be(documentId);
        versions[0]!["pdfSha256"]!.GetValue<string>().Should().NotBe(versions[1]!["pdfSha256"]!.GetValue<string>());
        v1.StatusCode.Should().Be(HttpStatusCode.OK);
        v2.StatusCode.Should().Be(HttpStatusCode.OK);
        factory.PdfRenderer.LastHtml.Should().Contain("اسم مصحح");
    }

    [Fact]
    public async Task A_correction_cannot_point_at_a_receipt_as_its_supporting_document()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (_, issued) = await client.SendAsync(HttpMethod.Get, $"{Certificates}?status=Issued&templateCode=TRN&pageSize=1", token: officer);
        var id = issued["data"]!["items"]![0]!["id"]!.GetValue<string>();
        var receiptFileId = await SeededReceiptFileIdAsync(client, education);

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/corrections",
            new { reason = "Typo", supportingDocumentFileId = receiptFileId }, officer);

        status.Should().Be(HttpStatusCode.BadRequest);
        body.ErrorCode().Should().Be("Certificates.SupportingDocumentNotFound");
    }

    [Fact]
    public async Task Uploads_are_checked_by_their_content_not_their_name()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var none = new Dictionary<string, string>();

        var (disguised, disguisedBody) = await client.SendFormAsync($"{Certificates}/files", none, SampleFiles.NotAnImage, "memo.png", officer);
        var (empty, emptyBody) = await client.SendFormAsync($"{Certificates}/files", none, [], "memo.pdf", officer);
        var (tooBig, tooBigBody) = await client.SendFormAsync($"{Certificates}/files", none,
            [.. SampleFiles.Pdf, .. new byte[10 * 1024 * 1024]], "memo.pdf", officer);
        var (ok, okBody) = await client.SendFormAsync($"{Certificates}/files", none, SampleFiles.Png, "scan.png", officer);

        disguised.Should().Be(HttpStatusCode.UnsupportedMediaType);
        disguisedBody.ErrorCode().Should().Be("Files.TypeNotAllowed");
        empty.Should().Be(HttpStatusCode.BadRequest);
        emptyBody.ErrorCode().Should().Be("Files.Empty");
        tooBig.Should().Be(HttpStatusCode.RequestEntityTooLarge);
        tooBigBody.ErrorCode().Should().Be("Files.TooLarge");
        ok.Should().Be(HttpStatusCode.Created);
        okBody["data"]!["contentType"]!.GetValue<string>().Should().Be("image/png");
    }

    [Fact]
    public async Task Receipt_files_open_only_for_staff_who_handle_payments()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var fileId = await SeededReceiptFileIdAsync(client, education);

        using var allowed = await client.GetRawAsync($"/api/v1/files/{fileId}", education);
        using var denied = await client.GetRawAsync($"/api/v1/files/{fileId}", officer);
        using var missing = await client.GetRawAsync($"/api/v1/files/{Guid.NewGuid()}", education);

        allowed.StatusCode.Should().Be(HttpStatusCode.OK);
        (await allowed.Content.ReadAsByteArrayAsync(TestContext.Current.CancellationToken)).Should().Equal(SampleFiles.Png);
        denied.StatusCode.Should().Be(HttpStatusCode.Forbidden);
        missing.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task A_trainee_uploads_their_receipt_through_the_private_link_once()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var enrollmentId = await UnpaidOpenEnrollmentAsync(client, education);

        var (created, link) = await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{enrollmentId}/receipt-link", token: education);
        var token = link["data"]!["url"]!.GetValue<string>().Split("/receipt/")[1];
        var (page, pageBody) = await client.SendAsync(HttpMethod.Get, $"/api/v1/public/receipts/{token}");
        var (noFile, _) = await client.SendFormAsync($"/api/v1/public/receipts/{token}", SampleFiles.Receipt());
        var (submitted, submittedBody) = await client.SendFormAsync($"/api/v1/public/receipts/{token}", SampleFiles.Receipt(), SampleFiles.Png);
        var (again, againBody) = await client.SendFormAsync($"/api/v1/public/receipts/{token}", SampleFiles.Receipt(), SampleFiles.Png);
        var (wrong, wrongBody) = await client.SendAsync(HttpMethod.Get, $"/api/v1/public/receipts/{token[..^2]}xx");
        var (_, enrollment) = await client.SendAsync(HttpMethod.Get, $"/api/v1/enrollments/{enrollmentId}", token: education);

        created.Should().Be(HttpStatusCode.OK);
        page.Should().Be(HttpStatusCode.OK);
        pageBody["data"]!["canUpload"]!.GetValue<bool>().Should().BeTrue();
        pageBody["data"]!.AsObject().Should().NotContainKey("id");
        noFile.Should().Be(HttpStatusCode.UnprocessableEntity);
        submitted.Should().Be(HttpStatusCode.OK);
        submittedBody["data"]!["paymentStatus"]!.GetValue<string>().Should().Be("ReceiptSubmitted");
        again.Should().Be(HttpStatusCode.Conflict);
        againBody.ErrorCode().Should().Be("Enrollments.ReceiptAlreadyIn");
        wrong.Should().Be(HttpStatusCode.NotFound);
        wrongBody.ErrorCode().Should().Be("Enrollments.ReceiptLinkInvalid");
        enrollment["data"]!["receiptFileId"].Should().NotBeNull();
    }

    [Fact]
    public async Task Confirming_the_payment_ends_the_link_and_a_new_link_cancels_the_old_one()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var enrollmentId = await UnpaidOpenEnrollmentAsync(client, education);

        var first = await LinkTokenAsync(client, education, enrollmentId);
        var second = await LinkTokenAsync(client, education, enrollmentId);
        var (oldLink, _) = await client.SendAsync(HttpMethod.Get, $"/api/v1/public/receipts/{first}");
        await client.SendFormAsync($"/api/v1/public/receipts/{second}", SampleFiles.Receipt(), SampleFiles.Pdf, "receipt.pdf");
        await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{enrollmentId}/payment/confirm",
            new { twoFactorCode = Totp.Now(MockDataSeeder.DevAuthenticatorKey) }, ceo);
        var (afterPaid, _) = await client.SendAsync(HttpMethod.Get, $"/api/v1/public/receipts/{second}");
        var (newLink, newLinkBody) = await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{enrollmentId}/receipt-link", token: education);

        oldLink.Should().Be(HttpStatusCode.NotFound);
        afterPaid.Should().Be(HttpStatusCode.NotFound);
        newLink.Should().Be(HttpStatusCode.Conflict);
        newLinkBody.ErrorCode().Should().Be("Enrollments.AlreadyPaid");
    }

    private static async Task<string> LinkTokenAsync(HttpClient client, string token, string enrollmentId)
    {
        var (_, link) = await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{enrollmentId}/receipt-link", token: token);
        return link["data"]!["url"]!.GetValue<string>().Split("/receipt/")[1];
    }

    private static async Task<string> UnpaidOpenEnrollmentAsync(HttpClient client, string token)
    {
        var (_, list) = await client.SendAsync(HttpMethod.Get, "/api/v1/enrollments?paymentStatus=Unpaid&cohortType=Open&pageSize=1", token: token);
        return list["data"]!["items"]![0]!["id"]!.GetValue<string>();
    }

    // The seeder attaches a PNG to the oldest receipt waiting for review.
    private static async Task<string> SeededReceiptFileIdAsync(HttpClient client, string token)
    {
        var (_, list) = await client.SendAsync(HttpMethod.Get, "/api/v1/enrollments?paymentStatus=ReceiptSubmitted&pageSize=1", token: token);
        var id = list["data"]!["items"]![0]!["id"]!.GetValue<string>();
        var (_, details) = await client.SendAsync(HttpMethod.Get, $"/api/v1/enrollments/{id}", token: token);
        return details["data"]!["receiptFileId"]!.GetValue<string>();
    }
}
