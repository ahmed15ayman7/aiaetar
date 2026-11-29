using Microsoft.AspNetCore.Mvc;

using Aiaetar.Services.Helper;

namespace Aiaetar.WebAPI.Helpers;

// The one IActionResult wrapper: the status code always comes from the ServiceResult.
public class ResultActionResult<T>(ServiceResult<T> result) : IActionResult
{
    public Task ExecuteResultAsync(ActionContext context) =>
        new ObjectResult(result) { StatusCode = result.StatusCode }.ExecuteResultAsync(context);
}

public class ResultActionResult(ServiceResult result) : IActionResult
{
    public Task ExecuteResultAsync(ActionContext context) =>
        new ObjectResult(result) { StatusCode = result.StatusCode }.ExecuteResultAsync(context);
}
