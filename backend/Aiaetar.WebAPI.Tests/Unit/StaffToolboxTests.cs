using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.AssistantService;

namespace Aiaetar.WebAPI.Tests.Unit;

public class StaffToolboxTests
{
    [Fact]
    public async Task A_tool_the_caller_does_not_hold_is_refused_before_it_reads_anything()
    {
        // No services: a refused call must never reach them.
        var toolbox = new StaffToolbox(null!, null!, null!, null!, null!, Microsoft.Extensions.Logging.Abstractions.NullLogger<StaffToolbox>.Instance);
        var held = new HashSet<string> { Permissions.ReportsView };

        var result = await toolbox.RunAsync(new ToolCall("x", StaffToolbox.FindCertificates, "{}"), held);
        var unknown = await toolbox.RunAsync(new ToolCall("y", "delete_everything", "{}"), held);

        result.Should().Contain("not available");
        unknown.Should().Contain("not available");
        StaffToolbox.For(held).Select(t => t.Name).Should().Equal(StaffToolbox.YearReport);
    }
}
