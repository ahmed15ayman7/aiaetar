using System.Text;
using System.Text.RegularExpressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Services.ProgramService;

// The website's programme catalogue arrives as a spreadsheet, not through a screen: 58 programs, with hours given for
// some and still missing for others. This reads that file and says what each row becomes, so the tool that writes the
// rows and the tests that check them agree on one set of rules.
//
// The rules that matter, and why:
// - A blank hours cell stays null. Weeks cannot become hours without hours per week, which nobody recorded, so a blank
//   means "not known yet" and the site shows no duration rather than a figure nobody gave.
// - A blank level stays null, for the same reason.
// - An image the site does not serve itself is refused, not stored: a placeholder URL is not a picture of a program.
// - Every row is Published: these are the programs the website already shows.

public sealed record ProgramImportRow(
    string Code,
    ProgramCategory Category,
    ProgramSiteCategory SiteCategory,
    string Title,
    string? TitleAr,
    string? Description,
    string? DescriptionAr,
    int? Hours,
    ProgramDelivery Delivery,
    ProgramLevel? Level,
    string? ImagePath,
    int Line);

public sealed record ProgramImportResult(IReadOnlyList<ProgramImportRow> Rows, IReadOnlyList<string> Errors)
{
    public int WithHours => Rows.Count(r => r.Hours is not null);
    public int WithoutHours => Rows.Count(r => r.Hours is null);
    public int WithImage => Rows.Count(r => r.ImagePath is not null);
}

public static partial class ProgramImport
{
    // The columns the file must have. Extra columns are ignored, so the sheet can carry notes for the client.
    public const string Columns =
        "code,catalogue_category,site_category,title_en,title_ar,description_en,description_ar,hours,delivery,level,image";

    public static ProgramImportResult Parse(string csv)
    {
        var rows = new List<ProgramImportRow>();
        var errors = new List<string>();
        var records = Records(csv.TrimStart('\uFEFF'));
        if (records.Count == 0)
            return new ProgramImportResult(rows, ["The file is empty."]);

        var header = records[0].Select(h => h.Trim().ToLowerInvariant()).ToList();
        foreach (var required in Columns.Split(','))
            if (!header.Contains(required))
                errors.Add($"The file has no '{required}' column. Expected: {Columns}");
        if (errors.Count > 0)
            return new ProgramImportResult(rows, errors);

        var index = header.Select((name, at) => (name, at)).ToDictionary(x => x.name, x => x.at);
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        for (var i = 1; i < records.Count; i++)
        {
            var line = i + 1;
            var cells = records[i];
            string Cell(string column) => index[column] < cells.Count ? cells[index[column]].Trim() : string.Empty;

            var code = Cell("code");
            if (!CodeShape().IsMatch(code))
            {
                errors.Add($"Line {line}: '{code}' is not a program code (3-32 letters, digits or dashes).");
                continue;
            }
            if (!seen.Add(code))
            {
                errors.Add($"Line {line}: {code} appears twice.");
                continue;
            }

            if (!Enum.TryParse<ProgramCategory>(Cell("catalogue_category"), true, out var category))
            {
                errors.Add($"Line {line}: '{Cell("catalogue_category")}' is not a catalogue category ({Names<ProgramCategory>()}).");
                continue;
            }
            if (!Enum.TryParse<ProgramSiteCategory>(Cell("site_category"), true, out var siteCategory))
            {
                errors.Add($"Line {line}: '{Cell("site_category")}' is not a site category ({Names<ProgramSiteCategory>()}).");
                continue;
            }
            if (!Enum.TryParse<ProgramDelivery>(Cell("delivery"), true, out var delivery))
            {
                errors.Add($"Line {line}: '{Cell("delivery")}' is not a delivery ({Names<ProgramDelivery>()}).");
                continue;
            }

            var title = Cell("title_en");
            if (title.Length == 0)
            {
                errors.Add($"Line {line}: {code} has no English title.");
                continue;
            }

            // Blank means nobody has given a figure. Anything else has to be a real number of hours.
            int? hours = null;
            var hoursText = Cell("hours");
            if (hoursText.Length > 0)
            {
                if (!int.TryParse(hoursText, out var parsed) || parsed is < 1 or > 2000)
                {
                    errors.Add($"Line {line}: {code} has hours '{hoursText}', which is not a number from 1 to 2000.");
                    continue;
                }
                hours = parsed;
            }

            ProgramLevel? level = null;
            var levelText = Cell("level");
            if (levelText.Length > 0)
            {
                if (!Enum.TryParse<ProgramLevel>(levelText, true, out var parsedLevel))
                {
                    errors.Add($"Line {line}: '{levelText}' is not a level ({Names<ProgramLevel>()}).");
                    continue;
                }
                level = parsedLevel;
            }

            // A picture has to be one the site serves. A URL somewhere else is a placeholder, and storing it would put
            // a stock photo in the catalogue as if it were the program's own.
            var image = Cell("image");
            if (image.Length > 0 && !image.StartsWith('/'))
            {
                errors.Add($"Line {line}: {code} points at '{image}', which the site does not serve. Leave the cell blank instead.");
                continue;
            }

            rows.Add(new ProgramImportRow(
                code,
                category,
                siteCategory,
                title,
                Null(Cell("title_ar")),
                Null(Cell("description_en")),
                Null(Cell("description_ar")),
                hours,
                delivery,
                level,
                Null(image),
                line));
        }

        return new ProgramImportResult(rows, errors);
    }

    // A new program from the file. The fee is left at zero: the catalogue has no prices for these programs, and the
    // site renders none.
    public static TrainingProgram ToProgram(ProgramImportRow row, DateTime now) => Apply(new TrainingProgram
    {
        Code = row.Code,
        Title = row.Title,
        CreatedAt = now,
        Fee = 0,
    }, row, now);

    // The same mapping for a program that already exists: everything the file owns is replaced, and what the file does
    // not carry (the fee, the cover file, the modules, the cohorts) is left alone.
    public static TrainingProgram Apply(TrainingProgram program, ProgramImportRow row, DateTime now)
    {
        program.Title = row.Title;
        program.TitleAr = row.TitleAr;
        program.Description = row.Description;
        program.DescriptionAr = row.DescriptionAr;
        program.Category = row.Category;
        program.Status = ProgramStatus.Published;
        program.Hours = row.Hours;
        program.Delivery = row.Delivery;
        program.Level = row.Level;
        program.SiteCategory = row.SiteCategory;
        program.ImagePath = row.ImagePath;
        program.UpdatedAt = now;
        return program;
    }

    private static string? Null(string value) => value.Length == 0 ? null : value;

    private static string Names<TEnum>() where TEnum : struct, Enum => string.Join(", ", Enum.GetNames<TEnum>());

    [GeneratedRegex("^[A-Za-z0-9-]{3,32}$")]
    private static partial Regex CodeShape();

    // RFC 4180, as much of it as a spreadsheet exports: quotes around a cell that holds a comma, a newline or a quote,
    // and a doubled quote inside a quoted cell. Arabic text needs no special handling; it is just characters.
    private static List<List<string>> Records(string text)
    {
        var records = new List<List<string>>();
        var record = new List<string>();
        var field = new StringBuilder();
        var quoted = false;

        for (var i = 0; i < text.Length; i++)
        {
            var c = text[i];
            if (quoted)
            {
                if (c != '"')
                {
                    field.Append(c);
                }
                else if (i + 1 < text.Length && text[i + 1] == '"')
                {
                    field.Append('"');
                    i++;
                }
                else
                {
                    quoted = false;
                }
                continue;
            }

            switch (c)
            {
                case '"':
                    quoted = true;
                    break;
                case ',':
                    record.Add(field.ToString());
                    field.Clear();
                    break;
                case '\r':
                    break;
                case '\n':
                    record.Add(field.ToString());
                    field.Clear();
                    Add(records, record);
                    record = [];
                    break;
                default:
                    field.Append(c);
                    break;
            }
        }

        record.Add(field.ToString());
        Add(records, record);
        return records;
    }

    // A line of only commas is a blank line in the sheet, not a row.
    private static void Add(List<List<string>> records, List<string> record)
    {
        if (record.Any(cell => cell.Trim().Length > 0))
            records.Add(record);
    }
}
