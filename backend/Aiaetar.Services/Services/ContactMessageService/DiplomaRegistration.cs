namespace Aiaetar.Services.Services.ContactMessageService;

// A diploma registration arrives as a contact message whose lines the site writes (web/src/lib/ims-registration.ts):
// the marker, then one labelled line per answer, the notes last because they may run over several lines.
public sealed record DiplomaRegistration(string Country, string JobTitle, string Employer, string Notes)
{
    public const string Marker = "تسجيل في الدبلومة المهنية في نظم الإدارة المتكاملة (IMS)";

    private const string NotesLabel = "\nملاحظات: ";

    public static DiplomaRegistration Parse(string message)
    {
        var notesAt = message.IndexOf(NotesLabel, StringComparison.Ordinal);
        var answers = (notesAt < 0 ? message : message[..notesAt]).Split('\n');
        string Answer(string label) =>
            answers.FirstOrDefault(l => l.StartsWith(label, StringComparison.Ordinal))?[label.Length..].Trim() ?? string.Empty;

        return new(Answer("الدولة: "), Answer("الوظيفة: "), Answer("جهة العمل: "),
            notesAt < 0 ? string.Empty : message[(notesAt + NotesLabel.Length)..].Trim());
    }
}
