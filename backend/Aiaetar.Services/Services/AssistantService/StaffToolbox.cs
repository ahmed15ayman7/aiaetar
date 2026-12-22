using System.Text.Json;

using FluentValidation;
using Microsoft.Extensions.Logging;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.CertificateService.Dtos;
using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Services.Services.ProgramService.Dtos;
using Aiaetar.Services.Services.ReportService;

namespace Aiaetar.Services.Services.AssistantService;

// The dashboard assistant's live reads. Each tool calls the same service method as the screen it stands for and is
// bound to that screen's permission: it is offered only to a holder, and checked again when run, since a model can
// name a tool it was not offered. Arguments pass the screen's own validator. Reads only; nothing here changes data.
public class StaffToolbox(
    ICertificateService certificates,
    IProgramService programs,
    IReportService reports,
    IValidator<CertificateQueryDto> certificateQuery,
    IValidator<ProgramQueryDto> programQuery,
    ILogger<StaffToolbox> logger)
{
    public const string CertificateStats = "certificate_stats";
    public const string FindCertificates = "find_certificates";
    public const string Programmes = "programmes";
    public const string YearReport = "year_report";

    // A handful of rows is enough to answer in a chat; the screen is where a full list belongs.
    private const int Rows = 10;

    private static readonly IReadOnlyList<(ChatTool Tool, string Permission)> All =
    [
        (new(CertificateStats, "Counts certificates by status, issued today, issued per month this year and last year, and verification-page checks this month.",
            AssistantToolbox.Parameters()), Permissions.CertificatesView),
        (new(FindCertificates, "Finds up to 10 certificates by serial (or its start) or holder name, optionally by status: Draft, PendingApproval, Returned, Issued, Suspended, Revoked, Expired. Also returns how many match in total.",
            AssistantToolbox.Parameters(("search", "Serial or holder name; empty for any."), ("status", "One of the statuses; empty for any."))), Permissions.CertificatesView),
        (new(Programmes, "Lists up to 10 programmes (code, title, status, category, hours, fee) by code or title, optionally by status: Draft, Published, Archived. Also returns how many match in total.",
            AssistantToolbox.Parameters(("search", "Code or title; empty for any."), ("status", "Draft, Published or Archived; empty for any."))), Permissions.PeopleView),
        (new(YearReport, "The reports screen's figures for a year: certificates and documents issued that year and the one before (and per month), verification checks, and open verification reports.",
            AssistantToolbox.Parameters(("year", "e.g. 2026; empty for this year."))), Permissions.ReportsView),
    ];

    public static IReadOnlyList<string> Names { get; } = [.. All.Select(t => t.Tool.Name)];

    public static IReadOnlyList<ChatTool> For(IReadOnlySet<string> held) => [.. All.Where(t => held.Contains(t.Permission)).Select(t => t.Tool)];

    public async Task<string> RunAsync(ToolCall call, IReadOnlySet<string> held)
    {
        var tool = All.FirstOrDefault(t => t.Tool.Name == call.Name);
        if (tool.Tool is null || !held.Contains(tool.Permission))
            return JsonSerializer.Serialize(new { error = "not available to this staff member" }, AssistantToolbox.Json);

        var arguments = AssistantToolbox.Arguments(call);
        string? Arg(string name) => AssistantToolbox.Argument(arguments, name) is { Length: > 0 } value ? value : null;

        logger.LogInformation("Staff assistant tool {Tool} called", call.Name);
        object result = call.Name switch
        {
            CertificateStats => (await certificates.GetStatsAsync()).Data!,
            FindCertificates => await FindCertificatesAsync(new CertificateQueryDto { Search = Arg("search"), Status = Arg("status"), PageSize = Rows }),
            Programmes => await ProgrammesAsync(new ProgramQueryDto { Search = Arg("search"), Status = Arg("status"), PageSize = Rows }),
            _ => await YearReportAsync(Arg("year")),
        };
        return JsonSerializer.Serialize(result, AssistantToolbox.Json);
    }

    private async Task<object> FindCertificatesAsync(CertificateQueryDto query)
    {
        if (!(await certificateQuery.ValidateAsync(query)).IsValid)
            return new { error = "invalid search or status" };
        var page = (await certificates.GetAllAsync(query)).Data!;
        return new
        {
            total = page.TotalItems,
            certificates = page.Items.Select(c => new { c.Serial, c.HolderName, c.TemplateName, program = c.ProgramTitle, c.Status, c.IssuedAt, c.ExpiresAt }),
        };
    }

    private async Task<object> ProgrammesAsync(ProgramQueryDto query)
    {
        if (!(await programQuery.ValidateAsync(query)).IsValid)
            return new { error = "invalid search or status" };
        var page = (await programs.GetAllAsync(query)).Data!;
        return new
        {
            total = page.TotalItems,
            programmes = page.Items.Select(p => new { p.Code, p.Title, p.Status, p.Category, p.Hours, p.Fee }),
        };
    }

    private async Task<object> YearReportAsync(string? year)
    {
        if (year is not null && (!int.TryParse(year, out var y) || y is < 2000 or > 2100))
            return new { error = "invalid year" };
        return (await reports.GetSummaryAsync(year is null ? null : int.Parse(year))).Data!;
    }
}
