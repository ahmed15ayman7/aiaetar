using Aiaetar.Services.Helper;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

public class ServiceResultTests
{
    [Fact]
    public void A_failure_carries_over_unchanged_to_another_result_type()
    {
        var errors = new Dictionary<string, string[]> { ["file"] = ["too large"] };
        var original = ServiceResult<int>.Fail("Too large", "Files.TooLarge", 413, errors);

        var typed = original.AsFailure<string>();
        var plain = original.AsFailure();
        var back = plain.AsFailure<Guid>();

        foreach (var (success, message, code, status, errs) in new[]
        {
            (typed.Success, typed.Message, typed.ErrorCode, typed.StatusCode, typed.Errors),
            (plain.Success, plain.Message, plain.ErrorCode, plain.StatusCode, plain.Errors),
            (back.Success, back.Message, back.ErrorCode, back.StatusCode, back.Errors),
        })
        {
            success.Should().BeFalse();
            message.Should().Be("Too large");
            code.Should().Be("Files.TooLarge");
            status.Should().Be(413);
            errs.Should().BeSameAs(errors);
        }
    }
}
