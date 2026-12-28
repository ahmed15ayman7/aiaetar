namespace Aiaetar.Services.Services.InAppNotificationService;

// Every kind of in-app notification the system raises, as module.event. The type is the only thing stored: the admin
// app turns it into a sentence in its own two languages (messages/*.json, "notifications.types"), so rewording never
// needs a migration and the two languages cannot drift apart in the database.
//
// What earns a push: a person has to act, or something they started has finished or broken. Everything that is a
// register to browse (counts, lists, the audit log, verification attempts) stays a page you open.
public static class InAppNotificationTypes
{
    // Certificates: a draft waits for an approver, and a draft came back to the person who prepared it.
    public const string CertificateSubmitted = "certificate.submitted";
    public const string CertificateReturned = "certificate.returned";

    // The other registers that go through the same two-step approval.
    public const string DocumentSubmitted = "document.submitted";
    public const string BadgeSubmitted = "badge.submitted";

    // Facility assessments: one signature after the other, and back to the auditor when one refuses.
    public const string AssessmentSubmitted = "assessment.submitted";
    public const string AssessmentReviewed = "assessment.reviewed";
    public const string AssessmentReturned = "assessment.returned";

    // A trainee sent a transfer receipt: someone has to confirm the payment.
    public const string ReceiptSubmitted = "payment.receipt-submitted";

    // From a facility's portal: a request, evidence for a finding or a badge, a transfer for its contract.
    public const string FacilityRequestReceived = "facility.request-received";
    public const string FacilityEvidenceSubmitted = "facility.evidence-submitted";
    public const string FacilityReceiptSubmitted = "facility.receipt-submitted";

    // The public site: a writer sent an article or a new version of one; a visitor reported a certificate that did
    // not verify.
    public const string MagazineSubmissionReceived = "magazine.submission-received";
    public const string MagazineSubmissionRevised = "magazine.submission-revised";
    public const string VerificationReportReceived = "verification.report-received";

    // Someone used the contact form: whoever answers the messages has a person waiting for an answer.
    public const string ContactMessageReceived = "contact.received";

    // Someone asked to join a program from its registration page.
    public const string RegistrationReceived = "registration.received";

    // Something the person started, finished without them watching.
    public const string BulkIssueFinished = "certificate.bulk-issue-finished";

    // The outbox gave up: nobody is told today, and the mail server quietly stops being used.
    public const string EmailGaveUp = "notification.email-gave-up";

    public static readonly IReadOnlyList<string> All =
    [
        CertificateSubmitted,
        CertificateReturned,
        DocumentSubmitted,
        BadgeSubmitted,
        AssessmentSubmitted,
        AssessmentReviewed,
        AssessmentReturned,
        ReceiptSubmitted,
        FacilityRequestReceived,
        FacilityEvidenceSubmitted,
        FacilityReceiptSubmitted,
        MagazineSubmissionReceived,
        MagazineSubmissionRevised,
        VerificationReportReceived,
        ContactMessageReceived,
        RegistrationReceived,
        BulkIssueFinished,
        EmailGaveUp,
    ];

    public static bool Exists(string type) => All.Contains(type);
}
