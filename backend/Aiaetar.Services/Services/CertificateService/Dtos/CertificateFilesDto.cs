namespace Aiaetar.Services.Services.CertificateService.Dtos;

// The ready certificate in each language, put on a draft. One left out stays as it is.
public class CertificateFilesDto
{
    public Guid? SourceFileId { get; set; }
    public Guid? SourceFileArId { get; set; }
}
