using System.Net;

using Aiaetar.WebAPI.Helpers;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class EnrollmentPaymentTests
{
    [Fact]
    public async Task Registration_snapshots_the_fee_applies_the_discount_and_makes_the_person_a_trainee()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (staff, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (cohortId, personId) = (await OpenHotelCohortAsync(client, staff), await StaffPersonAsync(client, staff));

        var (status, body) = await Register(client, staff, cohortId, personId, discount: 1000, reason: "Early registration");
        var (_, person) = await client.SendAsync(HttpMethod.Get, $"/api/v1/people/{personId}", token: staff);
        var (again, againBody) = await Register(client, staff, cohortId, personId);

        status.Should().Be(HttpStatusCode.Created);
        body["data"]!["fee"]!.GetValue<decimal>().Should().Be(9500);
        body["data"]!["amountDue"]!.GetValue<decimal>().Should().Be(8500);
        body["data"]!["paymentStatus"]!.GetValue<string>().Should().Be("Unpaid");
        person["data"]!["roles"]!.AsArray().Select(r => r!["role"]!.GetValue<string>()).Should().Contain("Trainee");
        again.Should().Be(HttpStatusCode.Conflict);
        againBody["data"]!["id"]!.GetValue<string>().Should().Be(body["data"]!["id"]!.GetValue<string>());
    }

    [Fact]
    public async Task Confirming_a_payment_needs_payments_confirm_and_a_fresh_two_factor_code()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (staff, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var enrollmentId = await RegisteredWithReceiptAsync(client, staff);

        var (byStaff, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{enrollmentId}/payment/confirm", new { twoFactorCode = "123456" }, staff);
        var (wrongCode, wrongBody) = await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{enrollmentId}/payment/confirm", new { twoFactorCode = "000000" }, ceo);
        var (confirmed, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{enrollmentId}/payment/confirm",
            new { twoFactorCode = Totp.Now(MockDataSeeder.DevAuthenticatorKey) }, ceo);

        byStaff.Should().Be(HttpStatusCode.Forbidden);
        wrongCode.Should().Be(HttpStatusCode.BadRequest);
        wrongBody.ErrorCode().Should().Be("Auth.StepUpFailed");
        confirmed.Should().Be(HttpStatusCode.OK);
        body["data"]!["paymentStatus"]!.GetValue<string>().Should().Be("Confirmed");
        body["data"]!["eligibleForCertificate"]!.GetValue<bool>().Should().BeTrue();
    }

    [Fact]
    public async Task A_rejected_receipt_can_be_submitted_again()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (staff, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var enrollmentId = await RegisteredWithReceiptAsync(client, staff);

        var (rejected, rejectedBody) = await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{enrollmentId}/payment/reject",
            new { reason = "The amount isn't visible." }, ceo);
        var (resubmitted, resubmittedBody) = await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{enrollmentId}/receipt",
            new { paymentRef = "IP99990000", paidAmount = 9500 }, staff);

        rejected.Should().Be(HttpStatusCode.OK);
        rejectedBody["data"]!["paymentRejectionReason"]!.GetValue<string>().Should().Be("The amount isn't visible.");
        resubmitted.Should().Be(HttpStatusCode.OK);
        resubmittedBody["data"]!["paymentStatus"]!.GetValue<string>().Should().Be("ReceiptSubmitted");
    }

    [Fact]
    public async Task Bulk_confirmation_previews_then_confirms_only_submitted_receipts_with_one_code()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (staff, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, waiting) = await client.SendAsync(HttpMethod.Get, "/api/v1/enrollments?paymentStatus=ReceiptSubmitted", token: staff);
        var (_, unpaid) = await client.SendAsync(HttpMethod.Get, "/api/v1/enrollments?paymentStatus=Unpaid&cohortType=Open&pageSize=1", token: staff);
        var ids = waiting["data"]!["items"]!.AsArray().Select(e => e!["id"]!.GetValue<string>())
            .Append(unpaid["data"]!["items"]![0]!["id"]!.GetValue<string>()).ToArray();

        var (_, preview) = await client.SendAsync(HttpMethod.Post, "/api/v1/enrollments/payments/bulk-confirm/preview", new { enrollmentIds = ids }, ceo);
        var (status, result) = await client.SendAsync(HttpMethod.Post, "/api/v1/enrollments/payments/bulk-confirm",
            new { enrollmentIds = ids, twoFactorCode = Totp.Now(MockDataSeeder.DevAuthenticatorKey) }, ceo);
        var (_, after) = await client.SendAsync(HttpMethod.Get, "/api/v1/enrollments?paymentStatus=ReceiptSubmitted", token: staff);

        preview["data"]!["confirmedCount"]!.GetValue<int>().Should().Be(4);
        preview["data"]!["skippedCount"]!.GetValue<int>().Should().Be(1);
        preview["data"]!["amountDiffersCount"]!.GetValue<int>().Should().Be(1, "one trainee transferred less than due");
        status.Should().Be(HttpStatusCode.OK);
        result["data"]!["confirmedCount"]!.GetValue<int>().Should().Be(4);
        after["data"]!["totalItems"]!.GetValue<int>().Should().Be(0);
    }

    [Fact]
    public async Task One_facility_payment_marks_everyone_in_the_cohort_paid_including_later_joiners()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (staff, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, cohorts) = await client.SendAsync(HttpMethod.Get, "/api/v1/cohorts?type=Contract", token: staff);
        var cohortId = cohorts["data"]!["items"]![0]!["id"]!.GetValue<string>();

        var (receipt, _) = await client.SendAsync(HttpMethod.Post,
            $"/api/v1/enrollments/{await FirstEnrollmentAsync(client, staff, cohortId)}/receipt", new { paymentRef = "x", paidAmount = 10 }, staff);
        var (paid, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/cohorts/{cohortId}/contract-payment/confirm",
            new { paymentRef = "BANK-7781", twoFactorCode = Totp.Now(MockDataSeeder.DevAuthenticatorKey) }, ceo);
        var (_, unpaidAfter) = await client.SendAsync(HttpMethod.Get, $"/api/v1/enrollments?cohortId={cohortId}&paymentStatus=Unpaid", token: staff);
        var (_, joiner) = await Register(client, staff, cohortId, await StaffPersonAsync(client, staff));

        receipt.Should().Be(HttpStatusCode.BadRequest, "facility trainees don't pay individually");
        paid.Should().Be(HttpStatusCode.OK);
        unpaidAfter["data"]!["totalItems"]!.GetValue<int>().Should().Be(0);
        joiner["data"]!["paymentStatus"]!.GetValue<string>().Should().Be("Confirmed");
    }

    [Fact]
    public async Task Registration_respects_capacity_and_closed_cohorts()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (staff, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (_, cohorts) = await client.SendAsync(HttpMethod.Get, "/api/v1/cohorts", token: staff);
        var items = cohorts["data"]!["items"]!.AsArray();
        var online = items.First(c => c!["code"]!.GetValue<string>().StartsWith("PRG-ONL"))!["id"]!.GetValue<string>();
        var cancelled = items.First(c => c!["status"]!.GetValue<string>() == "Cancelled")!["id"]!.GetValue<string>();
        var person = await StaffPersonAsync(client, staff);

        var (fills, _) = await Register(client, staff, online, person);
        var (full, fullBody) = await Register(client, staff, online, await StaffPersonAsync(client, staff, skip: 1));
        var (closed, closedBody) = await Register(client, staff, cancelled, person);

        fills.Should().Be(HttpStatusCode.Created);
        full.Should().Be(HttpStatusCode.Conflict);
        fullBody.ErrorCode().Should().Be("Enrollments.CohortFull");
        closed.Should().Be(HttpStatusCode.Conflict);
        closedBody.ErrorCode().Should().Be("Enrollments.CohortClosed");
    }

    private static Task<(HttpStatusCode, System.Text.Json.Nodes.JsonNode)> Register(HttpClient client, string access, string cohortId, string personId,
        decimal discount = 0, string? reason = null) =>
        client.SendAsync(HttpMethod.Post, $"/api/v1/cohorts/{cohortId}/enrollments", new { personId, discountAmount = discount, discountReason = reason }, access);

    private static async Task<string> RegisteredWithReceiptAsync(HttpClient client, string staff)
    {
        var (_, body) = await Register(client, staff, await OpenHotelCohortAsync(client, staff), await StaffPersonAsync(client, staff));
        var id = body["data"]!["id"]!.GetValue<string>();
        await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{id}/receipt", new { paymentRef = "IP12345678", paidAmount = 9500 }, staff);
        return id;
    }

    private static async Task<string> OpenHotelCohortAsync(HttpClient client, string access)
    {
        var (_, list) = await client.SendAsync(HttpMethod.Get, "/api/v1/cohorts?status=Open", token: access);
        return list["data"]!["items"]!.AsArray().First(c => c!["code"]!.GetValue<string>().StartsWith("PRG-DIP-001"))!["id"]!.GetValue<string>();
    }

    // Seeded staff members aren't registered anywhere yet.
    private static async Task<string> StaffPersonAsync(HttpClient client, string access, int skip = 0)
    {
        var (_, list) = await client.SendAsync(HttpMethod.Get, "/api/v1/people?role=Staff&pageSize=10", token: access);
        return list["data"]!["items"]![skip]!["id"]!.GetValue<string>();
    }

    private static async Task<string> FirstEnrollmentAsync(HttpClient client, string access, string cohortId)
    {
        var (_, list) = await client.SendAsync(HttpMethod.Get, $"/api/v1/enrollments?cohortId={cohortId}&pageSize=1", token: access);
        return list["data"]!["items"]![0]!["id"]!.GetValue<string>();
    }
}
