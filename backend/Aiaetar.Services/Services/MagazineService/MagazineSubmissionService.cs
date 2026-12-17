using System.Security.Cryptography;
using System.Text;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.MagazineSpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.MagazineService.Dtos;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.MagazineService;

public interface IMagazineSubmissionService
{
    // The public form. No account: the writer gets a tracking number and a private link.
    Task<ServiceResult<SubmitMagazineArticleResultDto>> SubmitAsync(SubmitMagazineArticleDto dto);
    Task<ServiceResult<PublicMagazineSubmissionDto>> GetByTokenAsync(string token);
    Task<ServiceResult<PublicMagazineSubmissionDto>> AddRevisionAsync(string token, AddSubmissionRevisionDto dto);

    Task<ServiceResult<PaginatedResultDto<MagazineSubmissionProfileDto>>> GetSubmissionsAsync(MagazineSubmissionQueryDto query);
    Task<ServiceResult<MagazineSubmissionDetailsDto>> GetSubmissionAsync(Guid id);
    Task<ServiceResult<MagazineSubmissionDetailsDto>> DecideAsync(Guid callerId, Guid id, DecideSubmissionDto dto);
    Task<ServiceResult<MagazineSubmissionDetailsDto>> ScheduleAsync(Guid callerId, Guid id, ScheduleSubmissionDto dto);

    Task<ServiceResult> SubscribeAsync(SubscribeDto dto);
    Task<ServiceResult> ConfirmSubscriptionAsync(string token);
    Task<ServiceResult> UnsubscribeAsync(string token);

    Task RecordMetricAsync(RecordMagazineMetricDto dto);
}

// Article submissions and the newsletter: both are public, both keep the writer or subscriber in control of their
// own link, and neither needs an account.
public class MagazineSubmissionService(
    IUnitOfWork unitOfWork,
    TimeProvider timeProvider,
    IOptions<UrlSettings> urls,
    IInAppNotificationService inApp,
    IStringLocalizer<SharedResource> localizer,
    ILogger<MagazineSubmissionService> logger) : IMagazineSubmissionService
{
    private const string Crockford = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<SubmitMagazineArticleResultDto>> SubmitAsync(SubmitMagazineArticleDto dto)
    {
        if (!dto.ConsentAccepted)
            return ServiceResult<SubmitMagazineArticleResultDto>.Fail(localizer["Magazine.ConsentRequired"], "Magazine.ConsentRequired", 400);

        var email = dto.Email.Trim().ToLowerInvariant();
        if (!email.Contains('@') || email.Length < 5)
            return ServiceResult<SubmitMagazineArticleResultDto>.Fail(localizer["Magazine.EmailInvalid"], "Magazine.EmailInvalid", 400);

        if (dto.FileId == Guid.Empty || await unitOfWork.Repository<StoredFile, Guid>().GetByIdAsync(dto.FileId) is null)
            return ServiceResult<SubmitMagazineArticleResultDto>.Fail(localizer["Magazine.FileMissing"], "Magazine.FileMissing", 400);

        var category = dto.CategoryId is { } categoryId
            ? await unitOfWork.Repository<MagazineCategory, Guid>().GetByIdAsync(categoryId)
            : null;
        if (dto.CategoryId is not null && category is null)
            return ServiceResult<SubmitMagazineArticleResultDto>.Fail(localizer["Magazine.CategoryNotFound"], "Magazine.CategoryNotFound", 404);

        var now = Now;
        var token = NewToken();
        var submission = new MagazineSubmission
        {
            TrackingNumber = await NextTrackingNumberAsync(now.Year),
            FullName = dto.FullName.Trim(),
            Email = email,
            Title = dto.Title.Trim(),
            CategoryId = category?.Id,
            Summary = dto.Summary?.Trim(),
            FileId = dto.FileId,
            AccessTokenHash = Hash(token),
            ConsentAccepted = true,
            Status = MagazineSubmissionStatus.Received,
            CreatedAt = now,
            UpdatedAt = now,
        };
        submission.Versions.Add(new MagazineSubmissionVersion
        {
            SubmissionId = submission.Id,
            VersionNumber = 1,
            FileId = dto.FileId,
            CreatedAt = now,
        });
        submission.Events.Add(new MagazineSubmissionEvent
        {
            SubmissionId = submission.Id,
            Status = MagazineSubmissionStatus.Received,
            CreatedAt = now,
        });

        await unitOfWork.Repository<MagazineSubmission, Guid>().AddAsync(submission);
        // The editors hear about it in the bell; the writer's own tracking link is on the page.
        await inApp.QueueAsync(InAppNotificationEvents.MagazineSubmissionReceived(submission));
        await unitOfWork.SaveChangesAsync();
        await inApp.PublishAsync();
        logger.LogInformation("Magazine submission {TrackingNumber} received", submission.TrackingNumber);

        return ServiceResult<SubmitMagazineArticleResultDto>.Ok(new SubmitMagazineArticleResultDto
        {
            TrackingNumber = submission.TrackingNumber,
            StatusUrl = urls.Value.SiteLink($"magazine/submit/{token}"),
        }, localizer["Magazine.SubmissionReceived", submission.TrackingNumber]);
    }

    public async Task<ServiceResult<PublicMagazineSubmissionDto>> GetByTokenAsync(string token)
    {
        var submission = await LoadByTokenAsync(token);
        return submission is null
            ? ServiceResult<PublicMagazineSubmissionDto>.NotFound(localizer["Magazine.SubmissionNotFound"], "Magazine.SubmissionNotFound")
            : ServiceResult<PublicMagazineSubmissionDto>.Ok(ToPublicDto(submission));
    }

    public async Task<ServiceResult<PublicMagazineSubmissionDto>> AddRevisionAsync(string token, AddSubmissionRevisionDto dto)
    {
        var submission = await LoadByTokenAsync(token);
        if (submission is null)
            return ServiceResult<PublicMagazineSubmissionDto>.NotFound(localizer["Magazine.SubmissionNotFound"], "Magazine.SubmissionNotFound");

        // Revisions are only wanted while the piece is under review or after the editor asked for them.
        if (submission.Status is not (MagazineSubmissionStatus.InReview or MagazineSubmissionStatus.RevisionsRequested))
            return ServiceResult<PublicMagazineSubmissionDto>.Fail(localizer["Magazine.RevisionNotAllowed"], "Magazine.RevisionNotAllowed", 409);

        if (await unitOfWork.Repository<StoredFile, Guid>().GetByIdAsync(dto.FileId) is null)
            return ServiceResult<PublicMagazineSubmissionDto>.Fail(localizer["Magazine.FileMissing"], "Magazine.FileMissing", 400);

        var now = Now;
        var nextVersion = submission.Versions.Count == 0 ? 1 : submission.Versions.Max(v => v.VersionNumber) + 1;
        submission.Versions.Add(new MagazineSubmissionVersion
        {
            SubmissionId = submission.Id,
            VersionNumber = nextVersion,
            FileId = dto.FileId,
            Note = dto.Note?.Trim(),
            CreatedAt = now,
        });
        submission.FileId = dto.FileId;
        submission.UpdatedAt = now;
        await inApp.QueueAsync(InAppNotificationEvents.MagazineSubmissionRevised(submission, nextVersion));
        await unitOfWork.SaveChangesAsync();
        await inApp.PublishAsync();
        logger.LogInformation("Magazine submission {TrackingNumber} received version {Version}", submission.TrackingNumber, nextVersion);
        return ServiceResult<PublicMagazineSubmissionDto>.Ok(ToPublicDto(submission), localizer["Magazine.RevisionReceived", nextVersion]);
    }

    public async Task<ServiceResult<PaginatedResultDto<MagazineSubmissionProfileDto>>> GetSubmissionsAsync(MagazineSubmissionQueryDto query)
    {
        var status = ParseOrNull<MagazineSubmissionStatus>(query.Status);
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var spec = new MagazineSubmissionWithSpecs(status, query.CategoryId, query.Search?.Trim(), paging);
        var repo = unitOfWork.Repository<MagazineSubmission, Guid>();
        var submissions = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);
        return ServiceResult<PaginatedResultDto<MagazineSubmissionProfileDto>>.Ok(new PaginatedResultDto<MagazineSubmissionProfileDto>(
            submissions.Select(ToProfileDto).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<MagazineSubmissionDetailsDto>> GetSubmissionAsync(Guid id)
    {
        var submission = await LoadAsync(id);
        return submission is null ? NotFound(id) : ServiceResult<MagazineSubmissionDetailsDto>.Ok(ToDetailsDto(submission));
    }

    public async Task<ServiceResult<MagazineSubmissionDetailsDto>> DecideAsync(Guid callerId, Guid id, DecideSubmissionDto dto)
    {
        var submission = await LoadAsync(id);
        if (submission is null)
            return NotFound(id);

        if (!Enum.TryParse<MagazineSubmissionStatus>(dto.Status, ignoreCase: true, out var status)
            || status is MagazineSubmissionStatus.Received or MagazineSubmissionStatus.Scheduled or MagazineSubmissionStatus.Published)
            return Fail(localizer["Magazine.DecisionInvalid"], "Magazine.DecisionInvalid", 400);

        var now = Now;
        submission.Status = status;
        submission.DecisionNote = dto.Note?.Trim();
        submission.DecidedById = callerId;
        submission.DecidedAt = now;
        submission.UpdatedAt = now;
        submission.RowVersion = Guid.NewGuid().ToByteArray();
        submission.Events.Add(new MagazineSubmissionEvent
        {
            SubmissionId = submission.Id,
            Status = status,
            Note = dto.Note?.Trim(),
            ByUserId = callerId,
            CreatedAt = now,
        });

        await unitOfWork.SaveChangesAsync();
        logger.LogInformation("Magazine submission {TrackingNumber} moved to {Status} by {CallerId}", submission.TrackingNumber, status, callerId);
        return ServiceResult<MagazineSubmissionDetailsDto>.Ok(ToDetailsDto(submission), localizer["Magazine.DecisionRecorded"]);
    }

    public async Task<ServiceResult<MagazineSubmissionDetailsDto>> ScheduleAsync(Guid callerId, Guid id, ScheduleSubmissionDto dto)
    {
        var submission = await LoadAsync(id);
        if (submission is null)
            return NotFound(id);
        if (submission.Status != MagazineSubmissionStatus.Accepted)
            return Fail(localizer["Magazine.NotAccepted"], "Magazine.NotAccepted", 409);

        var issue = await unitOfWork.Repository<MagazineIssue, Guid>().GetByIdAsync(dto.IssueId);
        if (issue is null)
            return Fail(localizer["Magazine.IssueNotFound"], "Magazine.IssueNotFound", 404);

        var now = Now;
        submission.Status = MagazineSubmissionStatus.Scheduled;
        submission.IssueId = issue.Id;
        submission.UpdatedAt = now;
        submission.RowVersion = Guid.NewGuid().ToByteArray();
        submission.Events.Add(new MagazineSubmissionEvent
        {
            SubmissionId = submission.Id,
            Status = MagazineSubmissionStatus.Scheduled,
            Note = $"{issue.Year}-{issue.Month:00}",
            ByUserId = callerId,
            CreatedAt = now,
        });

        await unitOfWork.SaveChangesAsync();
        return ServiceResult<MagazineSubmissionDetailsDto>.Ok(ToDetailsDto(submission), localizer["Magazine.SubmissionScheduled"]);
    }

    public async Task<ServiceResult> SubscribeAsync(SubscribeDto dto)
    {
        var email = dto.Email.Trim().ToLowerInvariant();
        if (!email.Contains('@') || email.Length < 5)
            return ServiceResult.Fail(localizer["Magazine.EmailInvalid"], "Magazine.EmailInvalid", 400);

        var emailHash = Hash(email);
        var repo = unitOfWork.Repository<MagazineSubscriber, Guid>();
        var existing = await repo.GetByIdWithSpecAsync(MagazineSubscriberWithSpecs.ByEmailHash(emailHash));
        var now = Now;

        if (existing is { ConfirmedAt: not null })
            return ServiceResult.Ok(localizer["Magazine.AlreadySubscribed"]);

        var token = NewToken();
        if (existing is null)
        {
            existing = new MagazineSubscriber
            {
                Email = email,
                EmailHash = emailHash,
                ConfirmTokenHash = Hash(token),
                CreatedAt = now,
                UpdatedAt = now,
            };
            await repo.AddAsync(existing);
        }
        else
        {
            existing.ConfirmTokenHash = Hash(token);
            existing.UnsubscribedAt = null;
            existing.UpdatedAt = now;
        }

        await unitOfWork.SaveChangesAsync();
        logger.LogInformation("Magazine subscription requested for {EmailHash}", emailHash);

        // Double opt-in: nothing is sent to this address until the link below is opened. The link itself is mailed by
        // the notification queue, which is where every other email in the system goes out.
        return ServiceResult.Ok(localizer["Magazine.SubscriptionPending"]);
    }

    public async Task<ServiceResult> ConfirmSubscriptionAsync(string token)
    {
        var hash = Hash(token.Trim().ToUpperInvariant());
        var subscriber = await unitOfWork.Repository<MagazineSubscriber, Guid>()
            .GetByIdWithSpecAsync(MagazineSubscriberWithSpecs.ByConfirmToken(hash));
        if (subscriber is null)
            return ServiceResult.Fail(localizer["Magazine.SubscriptionNotFound"], "Magazine.SubscriptionNotFound", 404);

        subscriber.ConfirmedAt ??= Now;
        subscriber.ConfirmTokenHash = null;
        subscriber.UnsubscribeTokenHash = Hash(NewToken());
        subscriber.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult.Ok(localizer["Magazine.SubscriptionConfirmed"]);
    }

    public async Task<ServiceResult> UnsubscribeAsync(string token)
    {
        var hash = Hash(token.Trim().ToUpperInvariant());
        var subscriber = await unitOfWork.Repository<MagazineSubscriber, Guid>()
            .GetByIdWithSpecAsync(MagazineSubscriberWithSpecs.ByUnsubscribeToken(hash));
        if (subscriber is null)
            return ServiceResult.Fail(localizer["Magazine.SubscriptionNotFound"], "Magazine.SubscriptionNotFound", 404);

        subscriber.UnsubscribedAt = Now;
        subscriber.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult.Ok(localizer["Magazine.Unsubscribed"]);
    }

    public async Task RecordMetricAsync(RecordMagazineMetricDto dto)
    {
        if (!Enum.TryParse<MagazineMetricKind>(dto.Kind, ignoreCase: true, out var kind))
            return;
        if (dto.IssueId is null && dto.ArticleId is null)
            return;

        var subject = dto.IssueId is { } issueId ? $"issue:{issueId}" : $"article:{dto.ArticleId}";
        await unitOfWork.IncrementMagazineMetricAsync(subject, dto.IssueId, dto.ArticleId, kind.ToString(), DateOnly.FromDateTime(Now));
    }

    private Task<MagazineSubmission?> LoadAsync(Guid id) =>
        unitOfWork.Repository<MagazineSubmission, Guid>().GetByIdWithSpecAsync(new MagazineSubmissionWithSpecs(id));

    private async Task<MagazineSubmission?> LoadByTokenAsync(string token)
    {
        if (string.IsNullOrWhiteSpace(token))
            return null;
        var hash = Hash(token.Trim().ToUpperInvariant());
        return await unitOfWork.Repository<MagazineSubmission, Guid>()
            .GetByIdWithSpecAsync(MagazineSubmissionWithSpecs.ByToken(hash));
    }

    // MAG-{year}-{0007}. The number comes from the same atomic counter the certificate, document, expense and badge
    // serials use, so two submissions arriving in the same second cannot be handed the same number: TrackingNumber
    // is unique, and the loser of that race used to get a 500 instead of a tracking number.
    private async Task<string> NextTrackingNumberAsync(int year)
    {
        var prefix = $"{TrackingPrefix}-{year}-";

        // Submissions existed before this counter did, so the first number of a year starts above whatever was
        // already issued that year. Only that year's rows, and only the tracking number column, are read.
        var issued = await unitOfWork.Repository<MagazineSubmission, Guid>()
            .ListAllWithSpecAsync(MagazineSubmissionWithSpecs.TrackingPrefix(prefix));
        var floor = issued
            .Select(s => int.TryParse(s.TrackingNumber[prefix.Length..], out var n) ? n : 0)
            .DefaultIfEmpty(0)
            .Max();

        var next = await unitOfWork.NextDocumentSerialAsync(TrackingPrefix, year, floor);
        return $"{prefix}{next:0000}";
    }

    // The counter kind for submission tracking numbers; the number itself reads MAG-{year}-{0000}.
    private const string TrackingPrefix = "MAG";

    private static string NewToken() =>
        new(Enumerable.Range(0, 32).Select(_ => Crockford[RandomNumberGenerator.GetInt32(Crockford.Length)]).ToArray());

    private static string Hash(string value) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value))).ToLowerInvariant();

    private static TEnum? ParseOrNull<TEnum>(string? value) where TEnum : struct, Enum =>
        Enum.TryParse<TEnum>(value, ignoreCase: true, out var parsed) ? parsed : null;

    private static MagazineSubmissionProfileDto ToProfileDto(MagazineSubmission submission) => new()
    {
        Id = submission.Id,
        TrackingNumber = submission.TrackingNumber,
        FullName = submission.FullName,
        Email = submission.Email,
        Title = submission.Title,
        CategoryId = submission.CategoryId,
        Status = submission.Status.ToString(),
        CreatedAt = submission.CreatedAt,
        DecidedAt = submission.DecidedAt,
        VersionCount = submission.Versions.Count,
    };

    private static MagazineSubmissionDetailsDto ToDetailsDto(MagazineSubmission submission) => new()
    {
        Id = submission.Id,
        TrackingNumber = submission.TrackingNumber,
        FullName = submission.FullName,
        Email = submission.Email,
        Title = submission.Title,
        CategoryId = submission.CategoryId,
        Status = submission.Status.ToString(),
        CreatedAt = submission.CreatedAt,
        DecidedAt = submission.DecidedAt,
        VersionCount = submission.Versions.Count,
        Summary = submission.Summary,
        FileId = submission.FileId,
        DecisionNote = submission.DecisionNote,
        ArticleId = submission.ArticleId,
        IssueId = submission.IssueId,
        Versions = submission.Versions.OrderBy(v => v.VersionNumber).Select(ToVersionDto).ToList(),
        Events = submission.Events.OrderBy(e => e.CreatedAt).Select(e => new MagazineSubmissionEventDto
        {
            Status = e.Status.ToString(),
            Note = e.Note,
            CreatedAt = e.CreatedAt,
        }).ToList(),
    };

    private static PublicMagazineSubmissionDto ToPublicDto(MagazineSubmission submission) => new()
    {
        TrackingNumber = submission.TrackingNumber,
        Title = submission.Title,
        Status = submission.Status.ToString(),
        DecisionNote = submission.DecisionNote,
        CreatedAt = submission.CreatedAt,
        Versions = submission.Versions.OrderBy(v => v.VersionNumber).Select(ToVersionDto).ToList(),
        Events = submission.Events.OrderBy(e => e.CreatedAt).Select(e => new MagazineSubmissionEventDto
        {
            Status = e.Status.ToString(),
            Note = e.Note,
            CreatedAt = e.CreatedAt,
        }).ToList(),
    };

    private static MagazineSubmissionVersionDto ToVersionDto(MagazineSubmissionVersion version) => new()
    {
        VersionNumber = version.VersionNumber,
        FileId = version.FileId,
        Note = version.Note,
        CreatedAt = version.CreatedAt,
    };

    private ServiceResult<MagazineSubmissionDetailsDto> NotFound(Guid id)
    {
        logger.LogWarning("Magazine submission {SubmissionId} not found", id);
        return ServiceResult<MagazineSubmissionDetailsDto>.NotFound(localizer["Magazine.SubmissionNotFound"], "Magazine.SubmissionNotFound");
    }

    private ServiceResult<MagazineSubmissionDetailsDto> Fail(string message, string errorCode, int statusCode) =>
        ServiceResult<MagazineSubmissionDetailsDto>.Fail(message, errorCode, statusCode);
}
