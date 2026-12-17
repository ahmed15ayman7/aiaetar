using System.Text.Json;

using Aiaetar.Data.Entities;
using Aiaetar.Services.Services.InAppNotificationService;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

// PayloadJson is varchar(2000) and the tests run on SQLite, which does not enforce that: a payload that is too long
// would only fail on Postgres, and it would fail the certificate, payment or submission that raised it. So the cap is
// asserted here, in the language that makes it hard - Arabic is escaped to six characters per character when stored.
public class InAppNotificationPayloadTests
{
    private static VerificationReport Report(string name, string? tried = null, string? organization = null) => new()
    {
        Name = name,
        Email = "someone@example.com",
        Note = "note",
        TriedValue = tried,
        Organization = organization,
    };

    [Fact]
    public void A_public_form_value_longer_than_the_column_keeps_the_payload_inside_it()
    {
        var request = InAppNotificationEvents.VerificationReportReceived(
            Report(new string('ن', 5000), new string('٩', 5000), new string('م', 5000)));

        request.Payload!.Values.Should().OnlyContain(v => v.Length <= 200);
        JsonSerializer.Serialize(request.Payload).Length.Should().BeLessThan(2000, "the column holds 2000 characters");
    }

    // The contact form takes a 4000-character message from a stranger, and the bell shows only its opening.
    [Fact]
    public void A_contact_message_longer_than_the_column_keeps_the_payload_inside_it()
    {
        var request = InAppNotificationEvents.ContactMessageReceived(new ContactMessage
        {
            Name = "منى عادل",
            Email = "someone@example.com",
            Phone = "+201000000000",
            Message = new string('م', 4000),
        });

        request.Payload!.Values.Should().OnlyContain(v => v.Length <= 200);
        JsonSerializer.Serialize(request.Payload).Length.Should().BeLessThan(2000, "the column holds 2000 characters");
        request.Payload!["excerpt"].Length.Should().Be(140, "the bell shows the same opening the register does");
    }

    [Fact]
    public void An_ordinary_payload_keeps_what_it_was_given()
    {
        var request = InAppNotificationEvents.VerificationReportReceived(
            Report("Mona Adel", "4TKW6BT30J", "Cairo University"));

        request.Payload!["name"].Should().Be("Mona Adel");
        request.Payload!["tried"].Should().Be("4TKW6BT30J");
        request.Payload!["title"].Should().Be("Cairo University");
    }

    [Fact]
    public void An_empty_value_is_left_out_rather_than_stored_as_nothing()
    {
        var request = InAppNotificationEvents.VerificationReportReceived(Report("Mona Adel", organization: "   "));

        request.Payload!.Should().ContainKey("name").And.NotContainKey("title");
    }
}
