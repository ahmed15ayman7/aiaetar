using System.Collections.Concurrent;
using System.Net;

using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.FileService;

// MinIO (or any S3-compatible service). Thread-safe and holds no per-request state: a Singleton.
public sealed class S3FileStorage : IFileStorage, IDisposable
{
    private readonly AmazonS3Client _client;
    private readonly StorageSettings _settings;
    private readonly ILogger<S3FileStorage> _logger;
    private readonly ConcurrentDictionary<FileBucket, Task> _bucketsReady = new();

    public S3FileStorage(IOptions<StorageSettings> options, ILogger<S3FileStorage> logger)
    {
        _settings = options.Value;
        _logger = logger;
        _client = new AmazonS3Client(
            new BasicAWSCredentials(_settings.AccessKey, _settings.SecretKey),
            new AmazonS3Config
            {
                ServiceURL = _settings.ServiceUrl,
                AuthenticationRegion = _settings.Region,
                ForcePathStyle = true, // MinIO serves buckets as paths, not subdomains

                // The SDK's default extra checksums aren't supported by every S3-compatible server.
                RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
                ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED,
            });
    }

    public async Task PutAsync(FileBucket bucket, string key, Stream content, string contentType, CancellationToken cancellationToken = default)
    {
        await EnsureBucketAsync(bucket, cancellationToken);
        await _client.PutObjectAsync(new PutObjectRequest
        {
            BucketName = BucketName(bucket),
            Key = key,
            InputStream = content,
            ContentType = contentType,
            AutoCloseStream = false,
        }, cancellationToken);
    }

    public async Task<Stream?> GetAsync(FileBucket bucket, string key, CancellationToken cancellationToken = default)
    {
        try
        {
            using var response = await _client.GetObjectAsync(BucketName(bucket), key, cancellationToken);
            var copy = new MemoryStream();
            await response.ResponseStream.CopyToAsync(copy, cancellationToken);
            copy.Position = 0;
            return copy;
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == HttpStatusCode.NotFound)
        {
            return null;
        }
    }

    public async Task DeleteAsync(FileBucket bucket, string key, CancellationToken cancellationToken = default)
    {
        try
        {
            await _client.DeleteObjectAsync(BucketName(bucket), key, cancellationToken);
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == HttpStatusCode.NotFound)
        {
        }
    }

    public void Dispose() => _client.Dispose();

    private string BucketName(FileBucket bucket) => _settings.BucketPrefix + bucket.ToString().ToLowerInvariant();

    // Creates each bucket once per process; buckets are private (no public policy is ever set).
    private Task EnsureBucketAsync(FileBucket bucket, CancellationToken cancellationToken) =>
        _bucketsReady.GetOrAdd(bucket, async b =>
        {
            var name = BucketName(b);
            try
            {
                await _client.PutBucketAsync(new PutBucketRequest { BucketName = name }, cancellationToken);
                _logger.LogInformation("Created storage bucket {Bucket}", name);
            }
            catch (AmazonS3Exception ex) when (ex.ErrorCode is "BucketAlreadyOwnedByYou" or "BucketAlreadyExists")
            {
            }
        });
}
