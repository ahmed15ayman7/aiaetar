using Microsoft.AspNetCore.Mvc.Filters;

using FluentValidation;

using ValidationException = Aiaetar.WebAPI.Middleware.ValidationException;

namespace Aiaetar.WebAPI.Helpers;

// Runs the FluentValidation validator registered for each action argument before the action executes.
// Replaces the deprecated FluentValidation.AspNetCore auto-validation package (docs/backend/scaffold-plan.md);
// failures become a ValidationException, which ExceptionMiddleware maps to 422.
public class FluentValidationFilter(IServiceProvider serviceProvider) : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        Dictionary<string, string[]>? errors = null;

        foreach (var argument in context.ActionArguments.Values)
        {
            if (argument is null)
                continue;

            var validatorType = typeof(IValidator<>).MakeGenericType(argument.GetType());
            if (serviceProvider.GetService(validatorType) is not IValidator validator)
                continue;

            var result = await validator.ValidateAsync(
                new ValidationContext<object>(argument), context.HttpContext.RequestAborted);
            if (result.IsValid)
                continue;

            errors ??= [];
            foreach (var group in result.Errors.GroupBy(e => e.PropertyName))
                errors[group.Key] = group.Select(e => e.ErrorMessage).ToArray();
        }

        if (errors is not null)
            throw new ValidationException(errors);

        await next();
    }
}
