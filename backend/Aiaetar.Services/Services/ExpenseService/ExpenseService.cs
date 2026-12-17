using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.ExpenseSpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.ExpenseService.Dtos;

namespace Aiaetar.Services.Services.ExpenseService;

// The institute's operating expenses: a register someone keeps, so the status the screen shows is always the one the
// dates imply. A reference is taken from a per-year counter, so two people entering at once cannot collide.
public class ExpenseService(
    IUnitOfWork unitOfWork,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<ExpenseService> logger) : IExpenseService
{
    public async Task<ServiceResult<PaginatedResultDto<ExpenseProfileDto>>> GetAllAsync(ExpenseQueryDto query)
    {
        var today = timeProvider.GetUtcNow().UtcDateTime.Date;
        var filter = new ExpenseFilter(query.Status, query.Category,
            query.From?.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc),
            query.To?.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc));
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var repo = unitOfWork.Repository<Expense, Guid>();
        var rows = await repo.ListAllWithSpecAsync(new ExpenseWithSpecs(filter, paging, today));
        var total = await repo.CountWithSpecAsync(new ExpenseWithSpecs(filter, today));

        return ServiceResult<PaginatedResultDto<ExpenseProfileDto>>.Ok(new PaginatedResultDto<ExpenseProfileDto>(
            rows.Select(x => ToDto(x, today)).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<ExpenseProfileDto>> CreateAsync(Guid callerId, CreateExpenseDto dto)
    {
        var dueAt = dto.DueAt.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var year = dueAt.Year;
        var number = await unitOfWork.NextExpenseSerialAsync(year);
        var expense = new Expense
        {
            Reference = $"EXP-{year}-{number:00000}",
            Category = dto.Category,
            Description = dto.Description.Trim(),
            Amount = dto.Amount,
            DueAt = dueAt,
            CreatedById = callerId,
            CreatedAt = timeProvider.GetUtcNow().UtcDateTime,
            UpdatedAt = timeProvider.GetUtcNow().UtcDateTime,
        };
        await unitOfWork.Repository<Expense, Guid>().AddAsync(expense);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Expense {Reference} recorded by {CallerId}: {Amount} due {DueAt}", expense.Reference, callerId, expense.Amount, expense.DueAt);
        return ServiceResult<ExpenseProfileDto>.Created(ToDto(expense, timeProvider.GetUtcNow().UtcDateTime.Date), localizer["Expenses.Created", expense.Reference]);
    }

    // Until it is paid; a paid expense is part of the books.
    public async Task<ServiceResult<ExpenseProfileDto>> UpdateAsync(Guid callerId, Guid id, CreateExpenseDto dto)
    {
        var repo = unitOfWork.Repository<Expense, Guid>();
        var expense = await repo.GetByIdAsync(id);
        if (expense is null)
            return ServiceResult<ExpenseProfileDto>.NotFound(localizer["Expenses.NotFound"], "Expenses.NotFound");
        if (expense.PaidAt != null)
            return ServiceResult<ExpenseProfileDto>.Conflict(localizer["Expenses.AlreadyPaid"], "Expenses.AlreadyPaid");

        var now = timeProvider.GetUtcNow().UtcDateTime;
        expense.Category = dto.Category;
        expense.Description = dto.Description.Trim();
        expense.Amount = dto.Amount;
        expense.DueAt = dto.DueAt.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        expense.UpdatedAt = now;
        repo.Update(expense);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Expense {Reference} edited by {CallerId}", expense.Reference, callerId);
        return ServiceResult<ExpenseProfileDto>.Ok(ToDto(expense, now.Date), localizer["Records.Updated"]);
    }

    public async Task<ServiceResult<ExpenseProfileDto>> MarkPaidAsync(Guid callerId, Guid id, MarkExpensePaidDto dto)
    {
        var repo = unitOfWork.Repository<Expense, Guid>();
        var expense = await repo.GetByIdAsync(id);
        if (expense is null)
            return ServiceResult<ExpenseProfileDto>.NotFound(localizer["Expenses.NotFound"], "Expenses.NotFound");
        if (expense.PaidAt != null)
            return ServiceResult<ExpenseProfileDto>.Conflict(localizer["Expenses.AlreadyPaid"], "Expenses.AlreadyPaid");

        var now = timeProvider.GetUtcNow().UtcDateTime;
        expense.PaidAt = dto.PaidAt?.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc) ?? now;
        expense.UpdatedAt = now;
        repo.Update(expense);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Expense {Reference} marked paid by {CallerId}", expense.Reference, callerId);
        return ServiceResult<ExpenseProfileDto>.Ok(ToDto(expense, now.Date), localizer["Expenses.Paid", expense.Reference]);
    }

    private static ExpenseProfileDto ToDto(Expense x, DateTime today) => new()
    {
        Id = x.Id,
        Reference = x.Reference,
        Category = x.Category.ToString(),
        Description = x.Description,
        Amount = x.Amount,
        DueAt = x.DueAt,
        PaidAt = x.PaidAt,
        Status = x.PaidAt != null ? "Paid" : x.DueAt < today ? "Overdue" : "Scheduled",
        CreatedAt = x.CreatedAt,
    };

    // A paid expense is part of the books and stays.
    public async Task<ServiceResult> DeleteAsync(Guid id)
    {
        var expense = await unitOfWork.Repository<Expense, Guid>().GetByIdAsync(id);
        return await unitOfWork.DeleteAsync(expense, "Expenses.NotFound", localizer, expense?.PaidAt is null);
    }
}
