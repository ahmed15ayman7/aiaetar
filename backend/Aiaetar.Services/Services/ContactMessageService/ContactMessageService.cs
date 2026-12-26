using System.Globalization;

using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.ContactSpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.BulkIssueService;
using Aiaetar.Services.Services.ContactMessageService.Dtos;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Services.StepUpService;

namespace Aiaetar.Services.Services.ContactMessageService;

// The public contact form and the staff list that reads it. The form has no account, so it is checked twice: the
// validator holds the field rules, and the service holds the rules a validator cannot see (the honeypot, and what an
// empty submission means).
public class ContactMessageService(
    IUnitOfWork unitOfWork,
    IInAppNotificationService inApp,
    IStepUpService stepUp,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<ContactMessageService> logger) : IContactMessageService
{
    public const int MaxExport = 10_000;
    private const int ExcerptLength = 140;

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult> SubmitAsync(CreateContactMessageDto dto)
    {
        // A bot fills every field it finds. Answer as if it worked and store nothing, so it learns nothing.
        if (!string.IsNullOrWhiteSpace(dto.Website))
            return ServiceResult.Ok(localizer["Contact.Sent"]);

        var now = Now;
        var message = new ContactMessage
        {
            Name = dto.Name!.Trim(),
            Email = dto.Email!.Trim().ToLowerInvariant(),
            Phone = dto.Phone!.Trim(),
            Message = dto.Message!.Trim(),
            Status = ContactMessageStatus.New,
            CreatedAt = now,
            UpdatedAt = now,
        };

        await unitOfWork.Repository<ContactMessage, Guid>().AddAsync(message);
        // Whoever answers the messages hears about it in the bell. QueueAsync and PublishAsync both guard themselves,
        // so a notification can never cost the visitor their message (scope).
        await inApp.QueueAsync(InAppNotificationEvents.ContactMessageReceived(message));
        await unitOfWork.SaveChangesAsync();
        await inApp.PublishAsync();
        return ServiceResult.Ok(localizer["Contact.Sent"]);
    }

    public async Task<ServiceResult<PaginatedResultDto<ContactMessageProfileDto>>> GetAsync(ContactMessageQueryDto query)
    {
        var pageIndex = query.PageIndex < 1 ? 1 : query.PageIndex;
        var pageSize = query.PageSize is < 1 or > 100 ? 20 : query.PageSize;
        var status = StatusOf(query.Status);
        var search = SearchOf(query.Search);
        var kind = query.Registrations ? DiplomaRegistration.Marker : null;

        var repo = unitOfWork.Repository<ContactMessage, Guid>();
        var paging = new PaginationSpecification { PageIndex = pageIndex, PageSize = pageSize };
        var items = await repo.ListAllWithSpecAsync(new ContactMessageWithSpecs(status, search, paging, kind));
        var total = await repo.CountWithSpecAsync(new ContactMessageWithSpecs(status, search, kind));

        var rows = items.Select(x => new ContactMessageProfileDto
        {
            Id = x.Id,
            Name = x.Name,
            Email = x.Email,
            Phone = x.Phone,
            Excerpt = x.Message.Length <= ExcerptLength ? x.Message : x.Message[..ExcerptLength] + "…",
            Status = x.Status.ToString(),
            CreatedAt = x.CreatedAt,
        }).ToList();

        return ServiceResult<PaginatedResultDto<ContactMessageProfileDto>>.Ok(
            new PaginatedResultDto<ContactMessageProfileDto>(rows, pageIndex, pageSize, total));
    }

    public async Task<ServiceResult<ContactMessageDetailsDto>> GetAsync(Guid id)
    {
        var message = await unitOfWork.Repository<ContactMessage, Guid>()
            .GetByIdWithSpecAsync(new ContactMessageWithSpecs(id));
        return message is null
            ? ServiceResult<ContactMessageDetailsDto>.Fail(localizer["Contact.NotFound"], "Contact.NotFound", 404)
            : ServiceResult<ContactMessageDetailsDto>.Ok(ToDetails(message));
    }

    public async Task<ServiceResult<ContactMessageDetailsDto>> MarkHandledAsync(Guid callerId, Guid id)
    {
        var message = await unitOfWork.Repository<ContactMessage, Guid>()
            .GetByIdWithSpecAsync(new ContactMessageWithSpecs(id));
        if (message is null)
            return ServiceResult<ContactMessageDetailsDto>.Fail(localizer["Contact.NotFound"], "Contact.NotFound", 404);

        // Marking a handled message handled again is not an error and does not move the first time it was dealt with.
        if (message.Status != ContactMessageStatus.Handled)
        {
            message.Status = ContactMessageStatus.Handled;
            message.HandledAt = Now;
            message.HandledByUserId = callerId;
            message.UpdatedAt = Now;
            await unitOfWork.SaveChangesAsync();
        }

        return ServiceResult<ContactMessageDetailsDto>.Ok(ToDetails(message), localizer["Contact.Handled"]);
    }

    public async Task<ServiceResult<FileDownload>> ExportRegistrationsAsync(Guid callerId, ExportRegistrationsDto dto)
    {
        logger.LogInformation("User {CallerId} exporting the diploma registrations", callerId);
        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return ServiceResult<FileDownload>.Fail(verified.Message!, verified.ErrorCode!, verified.StatusCode);

        var status = StatusOf(dto.Status);
        var search = SearchOf(dto.Search);
        // One row past the limit is enough to know there are too many.
        var paging = new PaginationSpecification { PageIndex = 1, PageSize = MaxExport + 1 };
        var items = await unitOfWork.Repository<ContactMessage, Guid>()
            .ListAllWithSpecAsync(new ContactMessageWithSpecs(status, search, paging, DiplomaRegistration.Marker));
        if (items.Count > MaxExport)
            return ServiceResult<FileDownload>.Fail(localizer["Certificates.ExportTooLarge", MaxExport], "Contact.ExportTooLarge");

        var sheet = new List<string[]>
        {
            new[] { "ReceivedAt", "Name", "Email", "Phone", "Country", "JobTitle", "Employer", "Notes", "Status" }
                .Select(k => localizer[$"Registrations.{k}"].Value).ToArray(),
        };
        sheet.AddRange(items.Select(x =>
        {
            var answers = DiplomaRegistration.Parse(x.Message);
            return new[]
            {
                CairoTime.FromUtc(x.CreatedAt).ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture), x.Name, x.Email, x.Phone,
                answers.Country, answers.JobTitle, answers.Employer, answers.Notes, localizer[$"Registrations.Status.{x.Status}"].Value,
            };
        }));

        // Scope: every export is recorded in the audit log, with what was exported.
        await unitOfWork.Repository<AuditEntry, Guid>().AddAsync(new AuditEntry
        {
            Action = "Exported",
            Entity = nameof(ContactMessage),
            ActorId = callerId,
            Changes = new()
            {
                ["rows"] = [null, items.Count.ToString()],
                ["filter"] = [null, $"registrations;status={status};search={search}"],
            },
        });
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<FileDownload>.Ok(new FileDownload(
            new MemoryStream(ExcelSheet.Write("Registrations", sheet, asTable: true)), ExcelSheet.ContentType, $"registrations-{Now:yyyyMMdd-HHmm}.xlsx"));
    }

    private static ContactMessageStatus? StatusOf(string? status) =>
        Enum.TryParse<ContactMessageStatus>(status, ignoreCase: true, out var parsed) ? parsed : null;

    private static string? SearchOf(string? search) => string.IsNullOrWhiteSpace(search) ? null : search.Trim();

    private static ContactMessageDetailsDto ToDetails(ContactMessage x) => new()
    {
        Id = x.Id,
        Name = x.Name,
        Email = x.Email,
        Phone = x.Phone,
        Message = x.Message,
        Status = x.Status.ToString(),
        CreatedAt = x.CreatedAt,
        HandledAt = x.HandledAt,
        HandledByUserId = x.HandledByUserId,
    };
}
