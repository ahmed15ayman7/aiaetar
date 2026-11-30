namespace Aiaetar.Data.Enums;

public enum PdfStatus
{
    // Nothing to render (not approved).
    None,

    // Approved; the background job will render, sign and store it.
    Pending,

    Rendered,

    // Gave up after repeated failures; can be retried from the certificate screen.
    Failed,
}
