using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.ExpenseService;
using Aiaetar.Services.Services.ExpenseService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The institute's operating expenses. Finance work, so it sits behind payments.confirm like the transfer queue: the
// people who confirm what comes in are the people who record what goes out.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/expenses")]
[Authorize(Policy = Permissions.PaymentsConfirm)]
public class ExpensesController(IExpenseService expenseService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] ExpenseQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<ExpenseProfileDto>>(await expenseService.GetAllAsync(query));

    [HttpPost]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Create([FromBody] CreateExpenseDto dto) =>
        new ResultActionResult<ExpenseProfileDto>(await expenseService.CreateAsync(User.GetUserId(), dto));

    // Marking one paid is the only change the register takes: an expense is never edited into a different amount.
    [HttpPost("{id:guid}/pay")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> MarkPaid(Guid id, [FromBody] MarkExpensePaidDto dto) =>
        new ResultActionResult<ExpenseProfileDto>(await expenseService.MarkPaidAsync(User.GetUserId(), id, dto));

    [HttpPut("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(Guid id, [FromBody] CreateExpenseDto dto) =>
        new ResultActionResult<ExpenseProfileDto>(await expenseService.UpdateAsync(User.GetUserId(), id, dto));

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(Guid id) =>
        new ResultActionResult(await expenseService.DeleteAsync(id));
}
