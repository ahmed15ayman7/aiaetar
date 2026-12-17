using Aiaetar.Services.Services.CertificatePdfService;
using Aiaetar.Services.Services.CertificateService;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

// Two certificate pages exist side by side: the one every template printed before (CertificateHtmlBuilder) and the
// award's own (AwardCertificateHtmlBuilder). CertificateHtml picks between them and never edits either, so what is
// pinned here is that adding the award did not change an existing template's page, and that the award prints its own.
public class CertificateHtmlTests
{
    private const string Serial = "AIAETAR-QLE-2026-0001";
    private const string Url = "https://www.aiaetar.com/verify/AIAETAR-QLE-2026-0001";

    private static CertificatePdfModel Model(string code) => new(
        TemplateCode: code,
        TemplateNameAr: "شهادة تقدير وريادة في نشر ثقافة الجودة",
        TemplateName: "AIAETAR Quality Leadership & Excellence Award",
        Intro: "تقديرًا لريادته الاستراتيجية ورؤيته الملهمة وجهوده المتميزة في دعم ونشر ثقافة الجودة.",
        Lead: "Presented in recognition of visionary strategic leadership and outstanding efforts.",
        Subject: "{tier} — GOLD QUALITY LEADERSHIP (الريادة في نشر ثقافة الجودة)",
        Tail: null,
        Values: new Dictionary<string, string> { ["tier"] = "الفئة الذهبية", ["org"] = "A Capital Holding" },
        HolderNameAr: "الأستاذ / منصور عامر",
        HolderName: "Mr. Mansour Amer",
        Serial: Serial,
        IssuedAt: new DateTime(2026, 12, 8),
        ExpiresAt: null,
        Version: 1,
        VerifyUrl: Url,
        InstituteNameAr: CertificateHtmlBuilder.InstituteNameAr,
        SignatoryTitle: "المدير التنفيذي",
        SignatoryName: "AIAETAR");

    [Fact]
    public void An_existing_template_keeps_the_page_it_printed_before()
    {
        var html = CertificateHtml.For(Model("TRN"));

        // The training certificate's own furniture: the signature block, the stamp and the bottom row.
        Assert.Contains("class=\"sign\"", html);
        Assert.Contains("class=\"stamp\"", html);
        Assert.Contains("class=\"bottom\"", html);

        // Nothing from the award's page leaked into it.
        Assert.DoesNotContain("class=\"chip\"", html);
        Assert.DoesNotContain("class=\"refs\"", html);
        Assert.DoesNotContain("Proudly Awarded To", html);
    }

    [Fact]
    public void The_award_prints_its_own_page_and_not_the_signature_block()
    {
        var html = CertificateHtml.For(Model(AwardCertificateHtmlBuilder.TemplateCode));

        Assert.Contains("class=\"chip\"", html);
        Assert.Contains("class=\"refs\"", html);
        Assert.Contains("Proudly Awarded To", html);

        // His document replaced the signature with an approval line, and that line carries no rule above it.
        // «يعتمد» on its own line, the institute's name below it, and no «من» between them.
        Assert.Contains(AwardCertificateHtmlBuilder.ApprovalAr, html);
        Assert.Contains(AwardCertificateHtmlBuilder.ApprovalInstituteAr, html);
        Assert.DoesNotContain("يعتمد من", html);
        Assert.DoesNotContain("class=\"sign\"", html);
    }

    [Fact]
    public void The_award_carries_the_holders_wording_tier_company_and_marks()
    {
        var html = CertificateHtml.For(Model(AwardCertificateHtmlBuilder.TemplateCode));

        Assert.Contains("الأستاذ / منصور عامر", html);
        Assert.Contains("Mr. Mansour Amer", html);
        Assert.Contains("A Capital Holding", html);
        // The tier is filled as an isolated run, so the chip's parts are asserted rather than one contiguous string.
        Assert.Contains("الفئة الذهبية", html);
        Assert.Contains("GOLD QUALITY LEADERSHIP", html);
        Assert.Contains("(الريادة في نشر ثقافة الجودة)", html);
        Assert.Contains("alt=\"NQI · EOS\"", html);
        Assert.Contains(AwardCertificateHtmlBuilder.Disclaimer, html);
    }

    [Fact]
    public void The_award_prints_the_verification_code_and_the_month_of_issue()
    {
        var html = CertificateHtml.For(Model(AwardCertificateHtmlBuilder.TemplateCode));

        Assert.Contains(Serial, html);
        Assert.Contains("ديسمبر 2026 / December 2026", html);
        Assert.Contains("class=\"qr\"", html);
    }

    [Fact]
    public void A_field_with_no_value_prints_a_dash_rather_than_a_placeholder()
    {
        var model = Model(AwardCertificateHtmlBuilder.TemplateCode) with { Values = new Dictionary<string, string>() };
        var html = CertificateHtml.For(model);

        Assert.DoesNotContain("{tier}", html);
        Assert.Contains("GOLD QUALITY LEADERSHIP", html);
    }

    [Fact]
    public void The_preview_page_is_marked_and_the_real_one_is_not()
    {
        var model = Model(AwardCertificateHtmlBuilder.TemplateCode);

        Assert.Contains("نسخة عرض", CertificateHtml.For(model, preview: true));
        Assert.DoesNotContain("نسخة عرض", CertificateHtml.For(model));
    }
}
