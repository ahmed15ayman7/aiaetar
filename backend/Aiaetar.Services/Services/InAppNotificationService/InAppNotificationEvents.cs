using System.Text.Json;

using Aiaetar.Data.Entities;
using Aiaetar.Services.Authorization;

namespace Aiaetar.Services.Services.InAppNotificationService;

// The one place each event says who hears about it and what the line shows. Call sites stay one line
// (QueueAsync(InAppNotificationEvents.X(...))) and the audience of a notification is never decided twice.
//
// Values only, in both languages: the admin app picks the language and writes the sentence.
public static class InAppNotificationEvents
{
    // ---- Certificates -------------------------------------------------------------------------------------

    // A draft went to the approvers. The person who prepared it is not told about their own action.
    public static InAppNotificationRequest CertificateSubmitted(Certificate certificate, CertificateVersion version, Guid preparedById) =>
        new(InAppNotificationTypes.CertificateSubmitted,
            InAppNotificationAudience.ToPermission(Permissions.CertificatesApprove, except: preparedById),
            Dedupe("certificate.submitted", version.Id, version.SubmittedAt),
            certificate.Id,
            Payload(
                ("name", version.HolderName),
                ("nameAr", version.HolderNameAr),
                ("serial", certificate.Serial),
                ("program", version.ProgramTitle),
                ("programAr", version.ProgramTitleAr)));

    // The scope: a returned draft reaches its preparer inside the system only, never by email.
    public static InAppNotificationRequest CertificateReturned(Certificate certificate, CertificateVersion version) =>
        new(InAppNotificationTypes.CertificateReturned,
            InAppNotificationAudience.ToUser(version.PreparedById),
            Dedupe("certificate.returned", version.Id, version.DecidedAt),
            certificate.Id,
            Payload(
                ("name", version.HolderName),
                ("nameAr", version.HolderNameAr),
                ("serial", certificate.Serial),
                ("reason", version.ReturnReason)));

    // ---- The other registers with the same two-step approval ----------------------------------------------

    public static InAppNotificationRequest DocumentSubmitted(Document document) =>
        new(InAppNotificationTypes.DocumentSubmitted,
            InAppNotificationAudience.ToPermission(Permissions.DocumentsApprove, except: document.CreatedById),
            Dedupe("document.submitted", document.Id, document.UpdatedAt),
            document.Id,
            Payload(
                ("title", document.Title),
                ("titleAr", document.TitleAr),
                ("name", document.HolderName),
                ("nameAr", document.HolderNameAr)));

    public static InAppNotificationRequest BadgeSubmitted(Badge badge) =>
        new(InAppNotificationTypes.BadgeSubmitted,
            InAppNotificationAudience.ToPermission(Permissions.BadgesApprove, except: badge.CreatedById),
            Dedupe("badge.submitted", badge.Id, badge.UpdatedAt),
            badge.Id,
            Payload(
                ("name", badge.Facility?.Name ?? badge.Number),
                ("nameAr", badge.Facility?.NameAr),
                ("title", badge.Scope),
                ("serial", badge.Number)));

    // Quality control signs second, the executive director last.
    public static InAppNotificationRequest AssessmentSubmitted(FacilityAssessment assessment) =>
        Assessment(InAppNotificationTypes.AssessmentSubmitted, assessment, assessment.SubmittedAt,
            InAppNotificationAudience.ToPermission(Permissions.QualityManage, except: assessment.SubmittedById));

    public static InAppNotificationRequest AssessmentReviewed(FacilityAssessment assessment) =>
        Assessment(InAppNotificationTypes.AssessmentReviewed, assessment, assessment.ReviewedAt,
            InAppNotificationAudience.ToPermission(Permissions.AssessmentsApprove, except: assessment.ReviewedById));

    public static InAppNotificationRequest AssessmentReturned(FacilityAssessment assessment, Guid auditorId, DateTime at) =>
        Assessment(InAppNotificationTypes.AssessmentReturned, assessment, at, InAppNotificationAudience.ToUser(auditorId));

    private static InAppNotificationRequest Assessment(string type, FacilityAssessment assessment, DateTime? at, InAppNotificationAudience audience) =>
        new(type, audience, Dedupe(type, assessment.Id, at), assessment.Id,
            Payload(
                ("name", assessment.Facility?.Name),
                ("nameAr", assessment.Facility?.NameAr),
                ("serial", assessment.Number),
                ("reason", assessment.ReturnReason)));

    // ---- Payments ----------------------------------------------------------------------------------------

    public static InAppNotificationRequest ReceiptSubmitted(Enrollment enrollment, Guid? recordedById) =>
        new(InAppNotificationTypes.ReceiptSubmitted,
            InAppNotificationAudience.ToPermission(Permissions.PaymentsConfirm, except: recordedById),
            Dedupe("payment.receipt-submitted", enrollment.Id, enrollment.ReceiptSubmittedAt),
            enrollment.Id,
            Payload(
                ("name", enrollment.Person?.FullName),
                ("nameAr", enrollment.Person?.FullNameAr),
                ("cohort", enrollment.Cohort?.Code),
                ("amount", (enrollment.PaidAmount ?? enrollment.AmountDue).ToString(System.Globalization.CultureInfo.InvariantCulture))));

    // ---- What a facility sends from its portal ------------------------------------------------------------

    public static InAppNotificationRequest FacilityRequestReceived(FacilityRequest request, Facility facility) =>
        FromFacility(InAppNotificationTypes.FacilityRequestReceived, Permissions.FacilitiesManage, facility, request.Id, request.CreatedAt,
            request.Number, request.Title, "request");

    public static InAppNotificationRequest FindingEvidenceSubmitted(QualityFinding finding, Facility facility, DateTime at) =>
        FromFacility(InAppNotificationTypes.FacilityEvidenceSubmitted, Permissions.QualityManage, facility, finding.Id, at,
            finding.Number, finding.Requirement, "finding");

    public static InAppNotificationRequest BadgeEvidenceSubmitted(Badge badge, BadgeCondition condition, DateTime at) =>
        FromFacility(InAppNotificationTypes.FacilityEvidenceSubmitted, Permissions.BadgesDraft, badge.Facility!, badge.Id, at,
            badge.Number, condition.TitleAr ?? condition.Title, "badge");

    public static InAppNotificationRequest ContractReceiptSubmitted(Cohort cohort, Facility facility, DateTime at) =>
        FromFacility(InAppNotificationTypes.FacilityReceiptSubmitted, Permissions.PaymentsConfirm, facility, cohort.Id, at,
            cohort.Code, cohort.ContractReceiptRef, "cohort");

    // "target" is the kind of record RelatedId names, so the admin app knows which page to open.
    private static InAppNotificationRequest FromFacility(
        string type, string permission, Facility facility, Guid id, DateTime at, string? serial, string? title, string target) =>
        new(type, InAppNotificationAudience.ToPermission(permission), Dedupe(type, id, at), id,
            Payload(
                ("name", facility.Name),
                ("nameAr", facility.NameAr),
                ("serial", serial),
                ("title", title),
                ("target", target)));

    // ---- What the public site sends in -------------------------------------------------------------------

    public static InAppNotificationRequest MagazineSubmissionReceived(MagazineSubmission submission) =>
        new(InAppNotificationTypes.MagazineSubmissionReceived,
            InAppNotificationAudience.ToPermission(Permissions.MagazineEdit),
            $"magazine.submission:{submission.Id}",
            submission.Id,
            Payload(
                ("tracking", submission.TrackingNumber),
                ("title", submission.Title),
                ("name", submission.FullName)));

    public static InAppNotificationRequest MagazineSubmissionRevised(MagazineSubmission submission, int version) =>
        new(InAppNotificationTypes.MagazineSubmissionRevised,
            InAppNotificationAudience.ToPermission(Permissions.MagazineEdit),
            Dedupe("magazine.revision", submission.Id, submission.UpdatedAt),
            submission.Id,
            Payload(
                ("tracking", submission.TrackingNumber),
                ("title", submission.Title),
                ("name", submission.FullName),
                ("version", version.ToString(System.Globalization.CultureInfo.InvariantCulture))));

    // "بلّغ المعهد": the scope says the CEO and the quality manager see these.
    public static InAppNotificationRequest VerificationReportReceived(VerificationReport report) =>
        new(InAppNotificationTypes.VerificationReportReceived,
            InAppNotificationAudience.ToPermission(Permissions.QualityView),
            $"verification.report:{report.Id}",
            report.Id,
            Payload(
                ("name", report.Name),
                ("tried", report.TriedValue),
                ("title", report.Organization)));

    // The contact form is open to anyone, so the line carries only what the visitor typed, and only the opening of
    // the message: enough to triage, never a wall of text in a toast.
    public static InAppNotificationRequest ContactMessageReceived(ContactMessage message) =>
        new(InAppNotificationTypes.ContactMessageReceived,
            InAppNotificationAudience.ToPermission(Permissions.SettingsManage),
            $"contact.received:{message.Id}",
            message.Id,
            Payload(
                ("name", message.Name),
                ("email", message.Email),
                ("excerpt", Excerpt(message.Message))));

    public static InAppNotificationRequest RegistrationReceived(Registration registration, TrainingProgram program) =>
        new(InAppNotificationTypes.RegistrationReceived,
            InAppNotificationAudience.ToPermission(Permissions.ProgramsManage),
            $"registration.received:{registration.Id}",
            registration.Id,
            Payload(
                ("name", registration.Name),
                ("title", program.TitleAr ?? program.Title)));

    // ---- Things that finish while nobody is watching ------------------------------------------------------

    public static InAppNotificationRequest BulkIssueFinished(BulkIssueJob job, Guid startedById) =>
        new(InAppNotificationTypes.BulkIssueFinished,
            InAppNotificationAudience.ToUser(startedById),
            $"bulk-issue:{job.Id}",
            job.Id,
            Payload(
                ("count", job.SucceededRows.ToString(System.Globalization.CultureInfo.InvariantCulture)),
                ("failed", job.FailedRows.ToString(System.Globalization.CultureInfo.InvariantCulture))));

    // The outbox gave up on a message after its last attempt: IT is the one who can fix the mail server.
    public static InAppNotificationRequest EmailGaveUp(EmailMessage message) =>
        new(InAppNotificationTypes.EmailGaveUp,
            InAppNotificationAudience.ToPermission(Permissions.SettingsManage),
            $"email.failed:{message.Id}",
            message.Id,
            Payload(
                ("template", message.TemplateKey),
                ("name", message.ToName)));

    // One event, one row per person: the key names the state change, so a retried action adds nothing. It carries the
    // moment of the change because the same record can legitimately be submitted again after it comes back.
    private static string Dedupe(string kind, Guid id, DateTime? at) =>
        at is { } moment
            ? $"{kind}:{id}:{moment.Ticks}"
            : $"{kind}:{id}";

    // PayloadJson is varchar(2000) and some of these values are text a stranger typed (a reporter's name, the value
    // they tried, the organization they named), so a long one could fail the save that raised the notification - and
    // SQLite, which the tests run on, does not enforce the column, so no test would have caught it. 200 characters is
    // more than a toast or a link needs.
    private const int MaxPayloadValueLength = 200;

    // And the whole thing has to fit even when every value is Arabic: serialized, non-Latin text becomes \uXXXX, six
    // characters per character. So the values are shortened until the JSON itself fits, not only each value.
    private const int MaxPayloadJsonLength = 1800;

    private static IReadOnlyDictionary<string, string> Payload(params (string Key, string? Value)[] values)
    {
        var payload = values
            .Where(x => !string.IsNullOrWhiteSpace(x.Value))
            .ToDictionary(x => x.Key, x => Truncate(x.Value!, MaxPayloadValueLength));

        for (var cap = MaxPayloadValueLength; cap > 8; cap /= 2)
        {
            if (JsonSerializer.Serialize(payload).Length <= MaxPayloadJsonLength)
                return payload;
            payload = payload.ToDictionary(x => x.Key, x => Truncate(x.Value, cap));
        }
        return payload;
    }

    private static string Truncate(string value, int length) =>
        value.Length <= length ? value : value[..length];

    // The same 140 characters the staff list shows, so the bell and the register agree about how much is shown.
    private const int MaxExcerptLength = 140;

    private static string Excerpt(string value) =>
        value.Length <= MaxExcerptLength ? value : value[..MaxExcerptLength];
}
