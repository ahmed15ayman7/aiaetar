using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Data.Entities;

// The last serial used per template per year. Incremented atomically in the database
// (IUnitOfWork.NextCertificateSerialAsync), so two approvals at once never share a number.
public class CertificateSerialCounter
{
    [MaxLength(16)]
    public required string TemplateCode { get; set; }
    public int Year { get; set; }
    public int LastValue { get; set; }
}
