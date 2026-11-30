namespace Aiaetar.WebAPI.Tests.Common;

// Real (tiny) files of each accepted type, plus one that isn't.
public static class SampleFiles
{
    public static readonly byte[] Png = Convert.FromBase64String(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==");

    public static readonly byte[] Pdf = System.Text.Encoding.ASCII.GetBytes(
        "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
        "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");

    // An HTML page renamed to .png: refused by content, whatever the name says.
    public static readonly byte[] NotAnImage = System.Text.Encoding.UTF8.GetBytes("<html><script>alert(1)</script></html>");

    public static Dictionary<string, string> Receipt(string paymentRef = "IP12345678", decimal paidAmount = 9500) => new()
    {
        ["paymentRef"] = paymentRef,
        ["paidAmount"] = paidAmount.ToString(System.Globalization.CultureInfo.InvariantCulture),
    };
}
