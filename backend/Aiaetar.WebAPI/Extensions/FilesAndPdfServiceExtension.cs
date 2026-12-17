using Aiaetar.Services.BackgroundJobs;
using Aiaetar.Services.Services.CertificatePdfService;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Settings;

namespace Aiaetar.WebAPI.Extensions;

public static class FilesAndPdfServiceExtension
{
    // File storage (MinIO/S3 or a folder), and the certificate PDF pipeline: render (Chromium), sign (PAdES), store.
    public static IServiceCollection AddFilesAndPdf(this IServiceCollection services, IConfiguration configuration, IHostEnvironment environment)
    {
        services.AddOptions<StorageSettings>().Bind(configuration.GetSection(StorageSettings.SectionName))
            .ValidateDataAnnotations()
            .Validate(s => s.Provider is "S3" or "FileSystem", "Storage:Provider must be S3 or FileSystem.")
            .Validate(s => s.Provider != "S3" || !string.IsNullOrWhiteSpace(s.ServiceUrl) && !string.IsNullOrWhiteSpace(s.AccessKey) && !string.IsNullOrWhiteSpace(s.SecretKey),
                "Storage:ServiceUrl, AccessKey and SecretKey are required for S3.")
            .ValidateOnStart();
        services.AddOptions<PdfSettings>().Bind(configuration.GetSection(PdfSettings.SectionName)).ValidateDataAnnotations().ValidateOnStart();

        // Outside Development and Testing a real signing certificate is required: fail at startup, not at the first PDF.
        var signingOptional = environment.IsDevelopment() || environment.IsEnvironment("Testing");
        services.AddOptions<SigningSettings>().Bind(configuration.GetSection(SigningSettings.SectionName))
            .Validate(s => signingOptional || !string.IsNullOrWhiteSpace(s.PfxBase64), "Signing:PfxBase64 is required outside Development.")
            .ValidateOnStart();

        var provider = configuration.GetSection(StorageSettings.SectionName)[nameof(StorageSettings.Provider)] ?? "FileSystem";
        if (provider == "S3")
            services.AddSingleton<IFileStorage, S3FileStorage>();
        else
            services.AddSingleton<IFileStorage, FileSystemFileStorage>();
        services.AddScoped<IFileService, FileService>();

        // One browser and one certificate for the whole process.
        services.AddSingleton<IPdfRenderer, ChromiumPdfRenderer>();
        services.AddSingleton<SigningCertificateProvider>();
        services.AddSingleton<IPdfSigner, PadesPdfSigner>();
        services.AddScoped<ICertificatePdfService, CertificatePdfService>();
        services.AddScoped<IBatchMinutesPdfService, BatchMinutesPdfService>();
        services.AddHostedService<CertificatePdfJob>();
        services.AddHostedService<OrphanUploadCleanupJob>();

        return services;
    }
}
