namespace Aiaetar.Services.Services.CertificatePdfService;

// Which page a certificate prints on. Every template prints on CertificateHtmlBuilder's page; the award (QLE) and
// the facility qualification (FQA, FQE) have their own layouts beside it. Adding a template must never change what an existing template renders, so this picks a builder
// and never edits one.
public static class CertificateHtml
{
    public static string For(CertificatePdfModel model, bool preview = false) =>
        model.TemplateCode switch
        {
            AwardCertificateHtmlBuilder.TemplateCode => AwardCertificateHtmlBuilder.Build(model, preview),
            FacilityQualificationHtmlBuilder.ArabicCode => FacilityQualificationHtmlBuilder.Build(model, english: false, preview),
            FacilityQualificationHtmlBuilder.EnglishCode => FacilityQualificationHtmlBuilder.Build(model, english: true, preview),
            _ => CertificateHtmlBuilder.Build(model, preview),
        };
}
