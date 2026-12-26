using System.Globalization;

using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Spreadsheet;

namespace Aiaetar.Services.Services.BulkIssueService;

// The first sheet of an .xlsx as text, and a one-sheet .xlsx from text. Just enough for the bulk-issue template,
// its upload and its error report.
public static class ExcelSheet
{
    public const string ContentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    // A small upload can unzip into a huge sheet; OpenXml refuses any part above this many characters.
    private const long MaxCharactersInPart = 20_000_000;

    // Rows (sheet row number, cells by column) of the first sheet. Null when the bytes aren't a readable .xlsx.
    public static List<(int RowNumber, string[] Cells)>? Read(Stream content, int columns)
    {
        SpreadsheetDocument document;
        try
        {
            document = SpreadsheetDocument.Open(content, false, new OpenSettings { MaxCharactersInPart = MaxCharactersInPart });
        }
        catch (Exception ex) when (ex is OpenXmlPackageException or InvalidDataException or IOException or FileFormatException or System.Xml.XmlException)
        {
            return null;
        }

        using (document)
        {
            var workbook = document.WorkbookPart;
            var sheet = workbook?.Workbook?.Sheets?.Elements<Sheet>().FirstOrDefault();
            if (workbook is null || sheet?.Id?.Value is not { } partId || workbook.GetPartById(partId) is not WorksheetPart part)
                return null;

            var shared = workbook.SharedStringTablePart?.SharedStringTable?.Elements<SharedStringItem>().Select(i => i.InnerText).ToArray() ?? [];
            var rows = new List<(int, string[])>();
            foreach (var row in part.Worksheet?.Descendants<Row>() ?? [])
            {
                var cells = new string[columns];
                var next = 0;
                foreach (var cell in row.Elements<Cell>())
                {
                    // Empty cells may be left out of the file, so the column comes from the reference ("C7"), not the position.
                    var column = cell.CellReference?.Value is { } reference ? ColumnIndex(reference) : next;
                    next = column + 1;
                    if (column < columns)
                        cells[column] = Text(cell, shared).Trim();
                }

                rows.Add(((int)(row.RowIndex?.Value ?? (uint)(rows.Count + 1)), cells.Select(c => c ?? string.Empty).ToArray()));
            }

            return rows;
        }
    }

    // A one-sheet workbook; every column is formatted as text, so ID numbers and phones keep their leading zeros.
    // asTable keeps the header row in view, gives it filter arrows, and runs right to left for an Arabic reader.
    public static byte[] Write(string sheetName, IReadOnlyList<string[]> rows, int columnWidth = 28, bool asTable = false)
    {
        using var stream = new MemoryStream();
        using (var document = SpreadsheetDocument.Create(stream, SpreadsheetDocumentType.Workbook))
        {
            var workbook = document.AddWorkbookPart();
            workbook.Workbook = new Workbook();

            var styles = workbook.AddNewPart<WorkbookStylesPart>();
            styles.Stylesheet = new Stylesheet(
                new Fonts(new Font(), new Font(new Bold())) { Count = 2 },
                new Fills(new Fill(new PatternFill { PatternType = PatternValues.None }), new Fill(new PatternFill { PatternType = PatternValues.Gray125 })) { Count = 2 },
                new Borders(new Border()) { Count = 1 },
                new CellFormats(
                    new CellFormat(),
                    new CellFormat { NumberFormatId = 49, ApplyNumberFormat = true }, // 49 = "@", text
                    new CellFormat { NumberFormatId = 49, ApplyNumberFormat = true, FontId = 1, ApplyFont = true }) { Count = 3 });

            var columnCount = rows.Count == 0 ? 1 : rows.Max(r => r.Length);
            var sheetPart = workbook.AddNewPart<WorksheetPart>();
            var data = new SheetData();
            for (var r = 0; r < rows.Count; r++)
            {
                var row = new Row { RowIndex = (uint)(r + 1) };
                for (var c = 0; c < rows[r].Length; c++)
                    row.Append(new Cell
                    {
                        CellReference = ColumnName(c) + (r + 1),
                        DataType = CellValues.InlineString,
                        InlineString = new InlineString(new Text(rows[r][c] ?? string.Empty)),
                        StyleIndex = r == 0 ? 2u : 1u,
                    });
                data.Append(row);
            }

            sheetPart.Worksheet = new Worksheet(
                new Columns(new Column { Min = 1, Max = (uint)columnCount, Width = columnWidth, CustomWidth = true, Style = 1 }),
                data);
            if (asTable)
            {
                sheetPart.Worksheet.InsertAt(new SheetViews(new SheetView(
                    new Pane { VerticalSplit = 1, TopLeftCell = "A2", ActivePane = PaneValues.BottomLeft, State = PaneStateValues.Frozen })
                    { WorkbookViewId = 0, RightToLeft = CultureInfo.CurrentUICulture.TextInfo.IsRightToLeft }), 0);
                sheetPart.Worksheet.Append(new AutoFilter { Reference = $"A1:{ColumnName(columnCount - 1)}{rows.Count}" });
            }
            workbook.Workbook.AppendChild(new Sheets(new Sheet { Id = workbook.GetIdOfPart(sheetPart), SheetId = 1, Name = sheetName }));
        }

        return stream.ToArray();
    }

    private static string Text(Cell cell, string[] shared)
    {
        var raw = cell.CellValue?.Text ?? cell.InlineString?.InnerText ?? string.Empty;
        if (cell.DataType?.Value == CellValues.SharedString)
            return int.TryParse(raw, out var i) && i >= 0 && i < shared.Length ? shared[i] : string.Empty;
        if (cell.DataType?.Value == CellValues.InlineString)
            return cell.InlineString?.InnerText ?? raw;

        // A number typed into a General cell: an ID number comes back as 2.95061521E+13, so write it out in full.
        return decimal.TryParse(raw, NumberStyles.Float, CultureInfo.InvariantCulture, out var number)
            ? number.ToString("0.##########", CultureInfo.InvariantCulture)
            : raw;
    }

    private static int ColumnIndex(string reference)
    {
        var index = 0;
        foreach (var c in reference.TakeWhile(char.IsAsciiLetter))
            index = index * 26 + (char.ToUpperInvariant(c) - 'A' + 1);
        return index - 1;
    }

    private static string ColumnName(int index) =>
        index < 26 ? ((char)('A' + index)).ToString() : ColumnName(index / 26 - 1) + (char)('A' + index % 26);
}
