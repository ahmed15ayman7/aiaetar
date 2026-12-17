namespace Aiaetar.Services.Services.ReportService.Dtos;

// The reports screen's figures. Every one is counted from rows in the tables; nothing here is a sample or an
// estimate, and a figure the tables cannot produce is left out of this DTO instead of being filled in.
public class ReportsSummaryDto
{
    // The year these figures are about; lastYear is Year - 1.
    public int Year { get; set; }

    // Certificates and other documents with IssuedAt in the period, both registers together.
    public int IssuedThisYear { get; set; }
    public int IssuedLastYear { get; set; }

    // Twelve entries, January first.
    public required IReadOnlyList<int> IssuedByMonthThisYear { get; set; }
    public required IReadOnlyList<int> IssuedLastYearMonths { get; set; }

    // Checks on the public verification page in the year.
    public int VerificationsThisYear { get; set; }

    // Reports from the public page still waiting for review ("بلّغ المعهد").
    public int OpenVerificationReports { get; set; }
}
