namespace Aiaetar.Services.Services.CertificatePdfService;

// Which page a certificate prints on. Every template prints on CertificateHtmlBuilder's page; the award (AWD) has its
// own layout beside it. Adding a template must never change what an existing template renders, so this picks a builder
// and never edits one.
public static class CertificateHtml
{
    public static string For(CertificatePdfModel model, bool preview = false) =>
        model.TemplateCode == AwardCertificateHtmlBuilder.TemplateCode
            ? AwardCertificateHtmlBuilder.Build(model, preview)
            : CertificateHtmlBuilder.Build(model, preview);
}
