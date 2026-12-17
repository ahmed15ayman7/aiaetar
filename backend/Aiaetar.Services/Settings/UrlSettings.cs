using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Services.Settings;

// Where links point, in one place: QR codes and emails link to the public site and the admin app, and the
// one-click unsubscribe header to this API. Urls__Site, Urls__Admin, Urls__Api.
public class UrlSettings
{
    public const string SectionName = "Urls";

    // The public site. The QR code on every certificate prints {Site}/verify/{code}, so once certificates are
    // issued this must never change (scope: the domain and the /verify path are permanent).
    [Required, Url]
    public string Site { get; set; } = "https://aiaetar.com";

    // The admin app: password links, "this wasn't me", the dashboard.
    [Required, Url]
    public string Admin { get; set; } = "https://admin.aiaetar.com";

    // This API, for links a mail app calls directly (one-click unsubscribe).
    [Required, Url]
    public string Api { get; set; } = "https://api.aiaetar.com";

    public string SiteLink(string path) => Join(Site, path);

    public string AdminLink(string path) => Join(Admin, path);

    public string ApiLink(string path) => Join(Api, path);

    private static string Join(string baseUrl, string path) => $"{baseUrl.TrimEnd('/')}/{path.TrimStart('/')}";
}
