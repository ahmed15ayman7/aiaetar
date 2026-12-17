using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.PeopleService;
using Aiaetar.Services.Services.PeopleService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/people")]
public class PeopleController(IPeopleService peopleService) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.PeopleView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] PersonQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<PersonProfileDto>>(await peopleService.GetAllAsync(query));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.PeopleView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDetails(Guid id) =>
        new ResultActionResult<PersonDetailsDto>(await peopleService.GetDetailsAsync(id));

    // POST so the ID number travels in the body, never in a URL that proxies and access logs keep.
    [HttpPost("lookup")]
    [Authorize(Policy = Permissions.PeopleView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Lookup([FromBody] PersonLookupDto dto) =>
        new ResultActionResult<PersonDetailsDto>(await peopleService.LookupAsync(dto));

    [HttpPost]
    [Authorize(Policy = Permissions.PeopleManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create([FromBody] CreatePersonDto dto) =>
        new ResultActionResult<PersonDetailsDto>(await peopleService.CreateAsync(User.GetUserId(), dto));

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.PeopleManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdatePersonDto dto) =>
        new ResultActionResult<PersonDetailsDto>(await peopleService.UpdateAsync(User.GetUserId(), id, dto));

    // The full national ID / passport number and phone. A separate, recorded request (scope: every reveal is logged).
    [HttpPost("{id:guid}/reveal")]
    [Authorize(Policy = Permissions.PeopleViewSensitive)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Reveal(Guid id) =>
        new ResultActionResult<RevealedPersonDataDto>(await peopleService.RevealAsync(User.GetUserId(), id));

    [HttpGet("name-suggestion")]
    [Authorize(Policy = Permissions.PeopleManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public IActionResult SuggestEnglishName([FromQuery] NameSuggestionQueryDto query) =>
        new ResultActionResult<NameSuggestionDto>(peopleService.SuggestEnglishName(query.ArabicName));

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.PeopleManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(Guid id) =>
        new ResultActionResult(await peopleService.DeleteAsync(id));
}
