using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AssistantService;
using Aiaetar.Services.Services.AssistantService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The assistant's knowledge base. Always live: the bank answers the public site, so editing it from the test
// environment would only hide the change.
[ApiController]
[ApiVersion("1.0")]
[LiveData]
[Route("api/v{version:apiVersion}/assistant/knowledge")]
[Authorize(Policy = Permissions.AssistantManage)]
public class KnowledgeController(IKnowledgeService knowledgeService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] KnowledgeQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<KnowledgeEntryDto>>(await knowledgeService.GetAllAsync(query));

    [HttpGet("unanswered")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUnanswered([FromQuery] int pageIndex = 1, [FromQuery] int pageSize = 10) =>
        new ResultActionResult<PaginatedResultDto<UnansweredQuestionDto>>(await knowledgeService.GetUnansweredAsync(pageIndex, pageSize));

    [HttpDelete("unanswered/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DismissUnanswered(Guid id) =>
        new ResultActionResult(await knowledgeService.DismissUnansweredAsync(id));

    [HttpGet("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(Guid id) =>
        new ResultActionResult<KnowledgeEntryDto>(await knowledgeService.GetAsync(id));

    [HttpPost]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Add([FromBody] SaveKnowledgeEntryDto dto) =>
        new ResultActionResult<KnowledgeEntryDto>(await knowledgeService.AddAsync(User.GetUserId(), dto));

    [HttpPut("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Update(Guid id, [FromBody] SaveKnowledgeEntryDto dto) =>
        new ResultActionResult<KnowledgeEntryDto>(await knowledgeService.UpdateAsync(User.GetUserId(), id, dto));

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(Guid id) =>
        new ResultActionResult(await knowledgeService.DeleteAsync(id));
}
