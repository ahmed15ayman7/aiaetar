using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.ExpenseService.Dtos;

namespace Aiaetar.Services.Services.ExpenseService;

public interface IExpenseService
{
    Task<ServiceResult<PaginatedResultDto<ExpenseProfileDto>>> GetAllAsync(ExpenseQueryDto query);
    Task<ServiceResult<ExpenseProfileDto>> CreateAsync(Guid callerId, CreateExpenseDto dto);
    Task<ServiceResult<ExpenseProfileDto>> MarkPaidAsync(Guid callerId, Guid id, MarkExpensePaidDto dto);
}
