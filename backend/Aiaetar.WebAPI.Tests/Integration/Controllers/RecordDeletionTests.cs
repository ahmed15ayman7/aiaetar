using System.Net;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// Deleting: a record nothing points at goes; one others point at, or one that has gone out, is refused with a 409.
public class RecordDeletionTests
{
    private const string Certificates = "/api/v1/certificates";
    private const string Facilities = "/api/v1/facilities";

    [Fact]
    public async Task A_facility_a_draft_names_is_refused_until_the_draft_is_deleted_for_good()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (_, created) = await client.SendAsync(HttpMethod.Post, Facilities, new { name = "Delta Linen Works", commercialRegister = "CR-2026-77101", activity = "Laundry" }, ceo);
        var facilityId = created["data"]!["id"]!.GetValue<string>();
        var (_, draft) = await client.SendAsync(HttpMethod.Post, Certificates, new
        {
            templateCode = "ORG",
            facilityId,
            fields = new Dictionary<string, string> { ["scope"] = "Laundry", ["sites"] = "Tanta" },
            eligibilityConfirmed = true,
        }, ceo);
        var certificateId = draft["data"]!["id"]!.GetValue<string>();

        var (inUse, inUseBody) = await client.SendAsync(HttpMethod.Delete, $"{Facilities}/{facilityId}", token: ceo);
        var (draftGone, _) = await client.SendAsync(HttpMethod.Delete, $"{Certificates}/{certificateId}", token: ceo);
        // The deleted draft waits in the recycle bin and still names the facility, until it is deleted for good.
        var (stillInUse, _) = await client.SendAsync(HttpMethod.Delete, $"{Facilities}/{facilityId}", token: ceo);
        var (purged, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/recycle-bin/certificate/{certificateId}/purge",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        var (facilityGone, _) = await client.SendAsync(HttpMethod.Delete, $"{Facilities}/{facilityId}", token: ceo);
        var (after, _) = await client.SendAsync(HttpMethod.Get, $"{Facilities}/{facilityId}", token: ceo);

        inUse.Should().Be(HttpStatusCode.Conflict);
        inUseBody.ErrorCode().Should().Be("Records.InUse");
        draftGone.Should().Be(HttpStatusCode.OK);
        stillInUse.Should().Be(HttpStatusCode.Conflict);
        purged.Should().Be(HttpStatusCode.OK);
        facilityGone.Should().Be(HttpStatusCode.OK);
        after.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task An_issued_certificate_and_its_holder_stay()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, issued) = await client.SendAsync(HttpMethod.Get, $"{Certificates}?status=Issued&templateCode=TRN&pageSize=1", token: ceo);
        var (_, details) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/{issued["data"]!["items"]![0]!["id"]!.GetValue<string>()}", token: ceo);
        var certificate = details["data"]!;

        var (certificateStatus, certificateBody) = await client.SendAsync(HttpMethod.Delete, $"{Certificates}/{certificate["id"]!.GetValue<string>()}", token: ceo);
        var (personStatus, personBody) = await client.SendAsync(HttpMethod.Delete, $"/api/v1/people/{certificate["personId"]!.GetValue<string>()}", token: ceo);

        certificateStatus.Should().Be(HttpStatusCode.Conflict);
        certificateBody.ErrorCode().Should().Be("Records.NotDeletable");
        personStatus.Should().Be(HttpStatusCode.Conflict);
        personBody.ErrorCode().Should().Be("Records.InUse");
    }

    [Fact]
    public async Task A_new_person_and_program_delete_and_an_editor_cannot_delete()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (editor, _) = await client.LoginAsync("editor@dev.aiaetar.local");
        var (_, program) = await client.SendAsync(HttpMethod.Post, "/api/v1/programs", new
        {
            code = "DEL-101",
            title = "Short course to delete",
            titleAr = "دورة قصيرة للمسح",
            category = "Course",
            fee = 0,
            status = "Draft",
        }, ceo);
        var programId = program["data"]!["id"]!.GetValue<string>();

        var (forbidden, _) = await client.SendAsync(HttpMethod.Delete, $"/api/v1/programs/{programId}", token: editor);
        var (deleted, deletedBody) = await client.SendAsync(HttpMethod.Delete, $"/api/v1/programs/{programId}", token: ceo);
        var (again, _) = await client.SendAsync(HttpMethod.Delete, $"/api/v1/programs/{programId}", token: ceo);

        forbidden.Should().Be(HttpStatusCode.Forbidden);
        deleted.Should().Be(HttpStatusCode.OK, deletedBody.ToJsonString());
        again.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task An_unpaid_expense_is_edited_and_deleted_and_a_paid_one_is_kept()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var year = DateTime.UtcNow.Year;
        async Task<string> NewExpenseAsync() =>
            (await client.SendAsync(HttpMethod.Post, "/api/v1/expenses", new { category = "Printing", description = "Stock", amount = 100, dueAt = $"{year}-12-20" }, ceo))
            .Body["data"]!["id"]!.GetValue<string>();
        var open = await NewExpenseAsync();
        var paid = await NewExpenseAsync();
        await client.SendAsync(HttpMethod.Post, $"/api/v1/expenses/{paid}/pay", new { }, ceo);
        var edit = new { category = "Venue", description = "Hall rent", amount = 900, dueAt = $"{year}-12-28" };

        var (edited, editedBody) = await client.SendAsync(HttpMethod.Put, $"/api/v1/expenses/{open}", edit, ceo);
        var (deleted, _) = await client.SendAsync(HttpMethod.Delete, $"/api/v1/expenses/{open}", token: ceo);
        var (paidEdit, _) = await client.SendAsync(HttpMethod.Put, $"/api/v1/expenses/{paid}", edit, ceo);
        var (paidDelete, paidDeleteBody) = await client.SendAsync(HttpMethod.Delete, $"/api/v1/expenses/{paid}", token: ceo);

        edited.Should().Be(HttpStatusCode.OK);
        editedBody["data"]!["amount"]!.GetValue<decimal>().Should().Be(900);
        editedBody["data"]!["category"]!.GetValue<string>().Should().Be("Venue");
        deleted.Should().Be(HttpStatusCode.OK);
        paidEdit.Should().Be(HttpStatusCode.Conflict);
        paidDelete.Should().Be(HttpStatusCode.Conflict);
        paidDeleteBody.ErrorCode().Should().Be("Records.NotDeletable");
    }
}
