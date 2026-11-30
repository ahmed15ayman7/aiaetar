using Microsoft.AspNetCore.Mvc;

using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.FileService.Dtos;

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

// Downloads: the file itself on success, the usual envelope otherwise. Same rule: the controller never branches.
public class FileResultActionResult(ServiceResult<FileDownload> result, bool inline = false) : IActionResult
{
    public async Task ExecuteResultAsync(ActionContext context)
    {
        if (!result.Success || result.Data is null)
        {
            await new ObjectResult(result) { StatusCode = result.StatusCode }.ExecuteResultAsync(context);
            return;
        }

        context.HttpContext.Response.RegisterForDispose(result.Data.Content);
        var file = new FileStreamResult(result.Data.Content, result.Data.ContentType)
        {
            FileDownloadName = inline ? null : result.Data.FileName,
        };
        if (inline)
            context.HttpContext.Response.Headers.ContentDisposition = $"inline; filename=\"{result.Data.FileName}\"";
        await file.ExecuteResultAsync(context);
    }
}
