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
}
