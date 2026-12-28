using System.Globalization;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;

using Aiaetar.Services.Services.ManualService.Dtos;

namespace Aiaetar.Services.Services.ManualService;

// The text side of a manual: tidying what a PDF gives, comparing a question with pages, and reading the model's sources.
public static partial class ManualText
{
    // A page with fewer letters than this is a scan, a title or a blank: worth a look at its picture.
    private const int FewLetters = 40;

    [GeneratedRegex(@"[\u200e\u200f\u202a-\u202e\u2066-\u2069\u064b-\u0652\u0640\0]")]
    private static partial Regex Marks();

    // A number inside Arabic comes with the space that follows it put before it: "7.4 حفظ" reads " 7.4حفظ".
    [GeneratedRegex(@"\u202a +([^\u202a-\u202e\n]*)\u202c")]
    private static partial Regex MisplacedSpace();

    // PDFs store the lam-alef pair as one shape, and it comes out backwards. After an alef it can only be the article
    // (الأمن read as األمن), so that case is put right.
    [GeneratedRegex("ا([أإآا])ل")]
    private static partial Regex SwappedArticle();

    [GeneratedRegex(@"[^\S\n]{3,}")]
    private static partial Regex WideGap();

    [GeneratedRegex(@"\n\s*\n\s*")]
    private static partial Regex BlankLines();

    [GeneratedRegex(@"\n[^\n\w]*SOURCES[^\n\w]*(?:\n|$)")]
    private static partial Regex SourcesLine();

    [GeneratedRegex(@"^\W*([0-9]{1,4})\s*\|\s*(.*)$")]
    private static partial Regex SourceRow();

    // Direction marks and vowel signs go (extraction misplaces them), presentation forms become plain letters.
    public static string Clean(string raw)
    {
        // A lone half of a surrogate pair, from a broken font table, would make Normalize throw.
        var text = Encoding.UTF8.GetString(Encoding.UTF8.GetBytes(raw)).Normalize(NormalizationForm.FormKC);
        text = SwappedArticle().Replace(Marks().Replace(MisplacedSpace().Replace(text, "$1 "), ""), "ال$1");
        text = string.Join('\n', WideGap().Replace(text, "   ").Split('\n').Select(line => line.Trim()));
        return BlankLines().Replace(text, "\n\n").Trim();
    }

    // Too little text, or a font whose characters mean nothing outside the file.
    public static bool NeedsPicture(string text) =>
        text.Count(char.IsLetter) < FewLetters
        || text.Count(c => c == '\ufffd' || char.GetUnicodeCategory(c) is UnicodeCategory.PrivateUse or UnicodeCategory.OtherNotAssigned) > text.Length / 20;

    public static byte[] ToBytes(float[] vector) => MemoryMarshal.AsBytes(vector.AsSpan()).ToArray();

    // The provider's vectors have length one, so the dot product is the cosine.
    public static float Similarity(float[] question, byte[] page)
    {
        var other = MemoryMarshal.Cast<byte, float>(page);
        var sum = 0f;
        for (var i = 0; i < Math.Min(question.Length, other.Length); i++)
            sum += question[i] * other[i];
        return sum;
    }

    // Splits the model's reply into the answer and its sources, keeping only pages it was really shown.
    public static ManualReplyDto ReadReply(string reply, IReadOnlyDictionary<int, string> shown)
    {
        var marker = SourcesLine().Matches("\n" + reply).LastOrDefault();
        if (marker is null)
            return new ManualReplyDto { Reply = reply.Trim() };

        var sources = ("\n" + reply)[(marker.Index + marker.Length)..].Split('\n')
            .Select(line => SourceRow().Match(line))
            .Where(m => m.Success)
            .Select(m => (Page: int.Parse(m.Groups[1].ValueSpan, CultureInfo.InvariantCulture), Quote: m.Groups[2].Value))
            .Where(s => shown.ContainsKey(s.Page))
            .DistinctBy(s => s.Page)
            .Select(s => new ManualSourceDto { Page = s.Page, Quote = FindQuote(shown[s.Page], s.Quote) })
            .ToList();
        return new ManualReplyDto { Reply = ("\n" + reply)[..marker.Index].Trim(), Sources = sources };
    }

    // The quote as the page has it (line breaks and gaps may differ), or null when it is not there.
    public static string? FindQuote(string page, string quote)
    {
        var words = quote.Trim().Trim('"', '«', '»', '“', '”', '.', '…').Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);
        if (words.Length == 0)
            return null;
        var match = Regex.Match(page, string.Join(@"\s+", words.Select(Regex.Escape)), RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
        return match.Success ? match.Value : null;
    }
}
