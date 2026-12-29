namespace Aiaetar.Data.Enums;

// Where a file lives. Each bucket has its own access rule (FileService) and retention.
public enum FileBucket
{
    // Signed certificate PDFs. Never deleted.
    Certificates,

    // InstaPay transfer receipts.
    Receipts,

    // Supporting documents for corrections (CERT-F06) and other records.
    Documents,

    // Files attached to a "report to the institute" from the public verification page.
    Reports,

    // Excel files uploaded for bulk certificate issue.
    Imports,

    // The institute's own guides, policies, forms and reports, as the library shows them.
    Library,

    // Magazine covers and issue PDFs, uploaded from the dashboard and public once their issue is published.
    Magazine,

    // A programme's picture on the public catalogue. Public by nature: anyone may read a file in this bucket.
    Programs,

    // A trainer's photo on the public trainers page, once the profile that carries it is published.
    Trainers,

    // A photograph on the about page's leadership block, once the entry that carries it is published.
    Team,

    // Facilities' operating manuals. Confidential to the facility and the institute's staff.
    Manuals,

    // Facilities' and holding companies' logos, printed on their reports.
    Logos,
}
