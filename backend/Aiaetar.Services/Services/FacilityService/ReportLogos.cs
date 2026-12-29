using Aiaetar.Data.Entities;
using Aiaetar.Services.Services.FileService;

namespace Aiaetar.Services.Services.FacilityService;

public interface IReportLogos
{
    // The facility's logo then its holding's, as data URIs for a report. A missing one is left out.
    Task<IReadOnlyList<string>> ForAsync(Facility? facility);
}

public class ReportLogos(IFileService fileService) : IReportLogos
{
    public async Task<IReadOnlyList<string>> ForAsync(Facility? facility)
    {
        var logos = new List<string>();
        foreach (var fileId in new[] { facility?.LogoFileId, facility?.Holding?.LogoFileId }.OfType<Guid>())
        {
            if (await fileService.OpenTrustedAsync(fileId) is not { } file)
                continue;
            await using var content = file.Content;
            using var bytes = new MemoryStream();
            await content.CopyToAsync(bytes);
            logos.Add($"data:{file.ContentType};base64,{Convert.ToBase64String(bytes.ToArray())}");
        }

        return logos;
    }
}
