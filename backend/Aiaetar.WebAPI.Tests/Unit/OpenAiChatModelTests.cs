using System.Net;
using System.Text;
using System.Text.Json.Nodes;

using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

using Aiaetar.Services.Services.AssistantService;
using Aiaetar.Services.Settings;

namespace Aiaetar.WebAPI.Tests.Unit;

public class OpenAiChatModelTests
{
    private sealed class Handler(HttpStatusCode status, string body) : HttpMessageHandler
    {
        public HttpRequestMessage? Request { get; private set; }
        public string? Sent { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Request = request;
            Sent = await request.Content!.ReadAsStringAsync(cancellationToken);
            return new HttpResponseMessage(status) { Content = new StringContent(body, Encoding.UTF8, "application/json") };
        }
    }

    private static OpenAiChatModel Model(Handler handler, string? key = "sk-test") =>
        new(new HttpClient(handler), Options.Create(new AssistantSettings { ApiKey = key, Model = "test-model" }), NullLogger<OpenAiChatModel>.Instance);

    [Fact]
    public async Task It_sends_the_conversation_with_the_key_and_reads_the_first_choice()
    {
        var handler = new Handler(HttpStatusCode.OK, """{"choices":[{"message":{"role":"assistant","content":"  أهلًا  "}}]}""");

        var reply = await Model(handler).CompleteAsync([new("system", "rules"), new("user", "hi")], TestContext.Current.CancellationToken);

        reply.Should().Be("أهلًا");
        handler.Request!.RequestUri!.ToString().Should().Be("https://api.openai.com/v1/chat/completions");
        handler.Request.Headers.Authorization!.ToString().Should().Be("Bearer sk-test");
        var sent = JsonNode.Parse(handler.Sent!)!;
        sent["model"]!.GetValue<string>().Should().Be("test-model");
        sent["messages"]!.AsArray().Select(m => m!["role"]!.GetValue<string>()).Should().Equal("system", "user");
    }

    [Fact]
    public async Task A_refusal_from_the_provider_or_a_missing_key_is_no_reply()
    {
        var refused = new Handler(HttpStatusCode.Unauthorized, """{"error":{"message":"bad key"}}""");
        var unused = new Handler(HttpStatusCode.OK, "{}");

        (await Model(refused).CompleteAsync([new("user", "hi")], TestContext.Current.CancellationToken)).Should().BeNull();
        (await Model(unused, key: null).CompleteAsync([new("user", "hi")], TestContext.Current.CancellationToken)).Should().BeNull();
        unused.Request.Should().BeNull("with no key nothing is sent");
    }
}
