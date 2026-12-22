using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.DepartmentService;
using Aiaetar.Services.Services.DepartmentService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The two department pages and the home cards that lead to them. Read-only counts.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/departments")]
public class DepartmentsController(IDepartmentService departmentService) : ControllerBase
{
    [HttpGet("quality")]
    [Authorize(Policy = Permissions.QualityView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetQuality() =>
        new ResultActionResult<QualityDepartmentDto>(await departmentService.GetQualityAsync());

    [HttpGet("training")]
    [Authorize(Policy = Permissions.PeopleView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTraining() =>
        new ResultActionResult<TrainingDepartmentDto>(await departmentService.GetTrainingAsync());
}
