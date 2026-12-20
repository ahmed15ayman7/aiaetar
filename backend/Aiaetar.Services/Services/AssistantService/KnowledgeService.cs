using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.AssistantSpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AssistantService.Dtos;

namespace Aiaetar.Services.Services.AssistantService;

// The assistant's question bank. Staff write each answer in both languages and publish it; only published entries
// will be used by the assistant. Publishing records who reviewed the wording and when.
public class KnowledgeService(
    IUnitOfWork unitOfWork,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<KnowledgeService> logger) : IKnowledgeService
{
    public async Task<ServiceResult<PaginatedResultDto<KnowledgeEntryDto>>> GetAllAsync(KnowledgeQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var filter = new KnowledgeFilter(query.Audience, query.Source, query.Status, query.Search);
        var repo = unitOfWork.Repository<KnowledgeEntry, Guid>();
        var rows = await repo.ListAllWithSpecAsync(new KnowledgeEntryWithSpecs(filter, paging));
        var total = await repo.CountWithSpecAsync(new KnowledgeEntryWithSpecs(filter));

        return ServiceResult<PaginatedResultDto<KnowledgeEntryDto>>.Ok(new PaginatedResultDto<KnowledgeEntryDto>(
            rows.Select(ToDto).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<KnowledgeEntryDto>> GetAsync(Guid id) =>
        await unitOfWork.Repository<KnowledgeEntry, Guid>().GetByIdAsync(id) is { } entry
            ? ServiceResult<KnowledgeEntryDto>.Ok(ToDto(entry))
            : ServiceResult<KnowledgeEntryDto>.NotFound(localizer["Knowledge.NotFound"], "Knowledge.NotFound");

    public async Task<ServiceResult<KnowledgeEntryDto>> AddAsync(Guid callerId, SaveKnowledgeEntryDto dto)
    {
        var now = timeProvider.GetUtcNow().UtcDateTime;
        var entry = new KnowledgeEntry { QuestionAr = dto.QuestionAr.Trim(), CreatedAt = now };
        Apply(entry, dto, callerId, now);
        await unitOfWork.Repository<KnowledgeEntry, Guid>().AddAsync(entry);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Knowledge entry {EntryId} ({Audience}, {Status}) added by {CallerId}", entry.Id, entry.Audience, entry.Status, callerId);
        return ServiceResult<KnowledgeEntryDto>.Created(ToDto(entry), localizer["Knowledge.Added"]);
    }

    public async Task<ServiceResult<KnowledgeEntryDto>> UpdateAsync(Guid callerId, Guid id, SaveKnowledgeEntryDto dto)
    {
        var repo = unitOfWork.Repository<KnowledgeEntry, Guid>();
        var entry = await repo.GetByIdAsync(id);
        if (entry is null)
            return ServiceResult<KnowledgeEntryDto>.NotFound(localizer["Knowledge.NotFound"], "Knowledge.NotFound");

        Apply(entry, dto, callerId, timeProvider.GetUtcNow().UtcDateTime);
        repo.Update(entry);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Knowledge entry {EntryId} saved as {Status} by {CallerId}", id, entry.Status, callerId);
        return ServiceResult<KnowledgeEntryDto>.Ok(ToDto(entry), localizer["Records.Updated"]);
    }

    public async Task<ServiceResult> DeleteAsync(Guid id) =>
        await unitOfWork.DeleteAsync(await unitOfWork.Repository<KnowledgeEntry, Guid>().GetByIdAsync(id), "Knowledge.NotFound", localizer);

    public async Task<ServiceResult<PaginatedResultDto<UnansweredQuestionDto>>> GetUnansweredAsync(int pageIndex, int pageSize)
    {
        var paging = new PaginationSpecification { PageIndex = pageIndex, PageSize = pageSize };
        var repo = unitOfWork.Repository<UnansweredQuestion, Guid>();
        var rows = await repo.ListAllWithSpecAsync(new UnansweredQuestionWithSpecs(paging));
        var total = await repo.CountWithSpecAsync(new UnansweredQuestionWithSpecs());
        return ServiceResult<PaginatedResultDto<UnansweredQuestionDto>>.Ok(new PaginatedResultDto<UnansweredQuestionDto>(
            rows.Select(x => new UnansweredQuestionDto { Id = x.Id, Question = x.Question, Count = x.Count, FirstAskedAt = x.FirstAskedAt, LastAskedAt = x.LastAskedAt }).ToList(),
            paging.PageIndex, paging.PageSize, total));
    }

    // A log row, not a record: dismissing deletes it outright rather than sending it to the recycle bin.
    public async Task<ServiceResult> DismissUnansweredAsync(Guid id)
    {
        var repo = unitOfWork.Repository<UnansweredQuestion, Guid>();
        if (await repo.GetByIdAsync(id) is not { } question)
            return ServiceResult.NotFound(localizer["Knowledge.UnansweredNotFound"], "Knowledge.UnansweredNotFound");
        repo.Delete(question);
        await unitOfWork.SaveChangesAsync();
        logger.LogInformation("Unanswered assistant question {QuestionId} dismissed", id);
        return ServiceResult.Ok(localizer["Knowledge.UnansweredDismissed"]);
    }

    // Saving a published entry again counts as a fresh review: whoever changed the wording stands behind it.
    private static void Apply(KnowledgeEntry entry, SaveKnowledgeEntryDto dto, Guid callerId, DateTime now)
    {
        entry.Audience = dto.Audience;
        entry.Source = dto.Source;
        entry.Tool = dto.Source == AssistantAnswerSource.Live ? dto.Tool : null;
        entry.QuestionAr = dto.QuestionAr.Trim();
        entry.QuestionEn = Clean(dto.QuestionEn);
        entry.Variants = Clean(dto.Variants);
        entry.AnswerAr = Clean(dto.AnswerAr);
        entry.AnswerEn = Clean(dto.AnswerEn);
        entry.Permission = dto.Audience == AssistantAudience.Staff ? Clean(dto.Permission) : null;
        entry.Status = dto.Status;
        entry.ReviewedById = dto.Status == KnowledgeStatus.Published ? callerId : null;
        entry.ReviewedAt = dto.Status == KnowledgeStatus.Published ? now : null;
        entry.UpdatedAt = now;
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static KnowledgeEntryDto ToDto(KnowledgeEntry x) => new()
    {
        Id = x.Id,
        Audience = x.Audience.ToString(),
        Source = x.Source.ToString(),
        Tool = x.Tool,
        QuestionAr = x.QuestionAr,
        QuestionEn = x.QuestionEn,
        Variants = x.Variants,
        AnswerAr = x.AnswerAr,
        AnswerEn = x.AnswerEn,
        Permission = x.Permission,
        Status = x.Status.ToString(),
        ReviewedAt = x.ReviewedAt,
        UpdatedAt = x.UpdatedAt,
    };
}
