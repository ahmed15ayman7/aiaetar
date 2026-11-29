using System.Reflection;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Tests.Architecture;

// Feature prompt Rule 6: no endpoint relies on an implicit default. Each one states [Authorize] (a permission
// policy, or authentication only) or [AllowAnonymous], on the action or its controller.
public class EndpointAuthorizationTests
{
    [Fact]
    public void Every_action_declares_its_authorization()
    {
        var actions = typeof(ResultActionResult).Assembly.GetTypes()
            .Where(t => typeof(ControllerBase).IsAssignableFrom(t) && !t.IsAbstract)
            .SelectMany(c => c.GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly)
                .Where(m => !m.IsSpecialName)
                .Select(m => (Controller: c, Action: m)));

        var undeclared = actions
            .Where(x => !Declares(x.Action) && !Declares(x.Controller))
            .Select(x => $"{x.Controller.Name}.{x.Action.Name}")
            .ToList();

        undeclared.Should().BeEmpty();
    }

    private static bool Declares(MemberInfo member) =>
        member.GetCustomAttributes<AuthorizeAttribute>(inherit: true).Any()
        || member.GetCustomAttributes<AllowAnonymousAttribute>(inherit: true).Any();
}
