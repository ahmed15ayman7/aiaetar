using Aiaetar.Data.Entities;
using Aiaetar.Services.Services.CertificatePdfService;
using Aiaetar.Services.Services.CertificateService;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

// The serial a certificate is issued under. The award keeps the shape his own document carries; every other template
// keeps the institute's shape, so adding the award moved nobody else's numbering.
public class CertificateSerialTests
{
    private static CertificateTemplate Template(string typeCode, string number) =>
        new() { TypeCode = typeCode, Number = number, Name = "n", Phase = "R1a" };

    [Fact]
    public void The_award_prints_his_own_shape()
    {
        Assert.Equal("AIAETAR-QLE-2026-0001", CertificateService.SerialFor(Template("QLE", "021"), 2026, 1));
        Assert.Equal("AIAETAR-QLE-2026-0010", CertificateService.SerialFor(Template("QLE", "021"), 2026, 10));
    }

    [Fact]
    public void Every_other_template_keeps_the_institute_shape()
    {
        Assert.Equal("TRN-001-2026-00001", CertificateService.SerialFor(Template("TRN", "001"), 2026, 1));
        Assert.Equal("APP-010-2027-00042", CertificateService.SerialFor(Template("APP", "010"), 2027, 42));
    }

    [Fact]
    public void The_awards_type_code_is_the_one_its_page_is_drawn_for()
    {
        Assert.Equal(AwardCertificateHtmlBuilder.TemplateCode, Template("QLE", "021").TypeCode);
    }
}
