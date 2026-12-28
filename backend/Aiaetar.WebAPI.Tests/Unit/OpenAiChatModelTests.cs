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

        var reply = await Model(handler).CompleteAsync([new("system", "rules"), new("user", "hi")], [], TestContext.Current.CancellationToken);

        reply!.Content.Should().Be("أهلًا");
        reply.ToolCalls.Should().BeEmpty();
        handler.Request!.RequestUri!.ToString().Should().Be("https://api.openai.com/v1/chat/completions");
        handler.Request.Headers.Authorization!.ToString().Should().Be("Bearer sk-test");
        var sent = JsonNode.Parse(handler.Sent!)!;
        sent["model"]!.GetValue<string>().Should().Be("test-model");
        sent["messages"]!.AsArray().Select(m => m!["role"]!.GetValue<string>()).Should().Equal("system", "user");
        sent["tools"].Should().BeNull("no tools offered, none sent");
    }

    [Fact]
    public async Task A_refusal_from_the_provider_or_a_missing_key_is_no_reply()
    {
        var refused = new Handler(HttpStatusCode.Unauthorized, """{"error":{"message":"bad key"}}""");
        var unused = new Handler(HttpStatusCode.OK, "{}");

        (await Model(refused).CompleteAsync([new("user", "hi")], [], TestContext.Current.CancellationToken)).Should().BeNull();
        (await Model(unused, key: null).CompleteAsync([new("user", "hi")], [], TestContext.Current.CancellationToken)).Should().BeNull();
        unused.Request.Should().BeNull("with no key nothing is sent");
    }

    [Fact]
    public async Task It_offers_the_tools_reads_the_calls_and_sends_back_the_results()
    {
        var handler = new Handler(HttpStatusCode.OK,
            """{"choices":[{"message":{"role":"assistant","content":null,"tool_calls":[{"id":"call_1","type":"function","function":{"name":"badge","arguments":"{\"number\":\"B-1\"}"}}]}}]}""");
        var call = new ToolCall("call_0", "programs", "{}");

        var reply = await Model(handler).CompleteAsync(
            [new("user", "hi"), new("assistant", null, [call]), new("tool", """{"ok":true}""", ToolCallId: "call_0")],
            AssistantToolbox.Definitions, TestContext.Current.CancellationToken);

        reply!.Content.Should().BeNull();
        reply.ToolCalls.Should().ContainSingle().Which.Should().Be(new ToolCall("call_1", "badge", """{"number":"B-1"}"""));
        var sent = JsonNode.Parse(handler.Sent!)!;
        sent["tools"]!.AsArray().Select(t => t!["function"]!["name"]!.GetValue<string>()).Should().BeEquivalentTo([.. AssistantTools.All, AssistantToolbox.Unanswered]);
        sent["messages"]![1]!["tool_calls"]![0]!["function"]!["name"]!.GetValue<string>().Should().Be("programs");
        sent["messages"]![2]!["tool_call_id"]!.GetValue<string>().Should().Be("call_0");
    }

    [Fact]
    public async Task It_embeds_texts_and_refuses_an_incomplete_answer()
    {
        var handler = new Handler(HttpStatusCode.OK, """{"data":[{"embedding":[1,0]},{"embedding":[0,1]}]}""");

        var vectors = await Model(handler).EmbedAsync(["a", "b"], TestContext.Current.CancellationToken);

        vectors.Should().BeEquivalentTo(new[] { new[] { 1f, 0f }, new[] { 0f, 1f } });
        handler.Request!.RequestUri!.ToString().Should().Be("https://api.openai.com/v1/embeddings");
        (await Model(handler).EmbedAsync(["a", "b", "c"], TestContext.Current.CancellationToken)).Should().BeNull();
    }

    [Theory]
    [InlineData("نص", "stop", "نص", true)]
    [InlineData("BLANK", "stop", "", true)]
    [InlineData("UNREADABLE", "stop", "", false)]
    [InlineData("نص مقطوع", "length", "", false)]
    public async Task It_reads_a_page_picture(string content, string finish, string text, bool readable)
    {
        var handler = new Handler(HttpStatusCode.OK, $$"""{"choices":[{"message":{"content":"{{content}}"},"finish_reason":"{{finish}}"}]}""");

        var page = await Model(handler).ReadPictureAsync([1, 2], TestContext.Current.CancellationToken);

        page.Should().Be(new PictureText(text, readable));
        handler.Sent.Should().Contain("data:image/jpeg;base64,AQI=");
    }

    [Theory]
    [InlineData("  My phone is 010 1234 5678, call me ", "My phone is •••, call me", "my phone is call me")]
    [InlineData("رقمي القومي ٢٩٨٠١٠١١٢٣٤٥٦٧", "رقمي القومي •••", "رقمي القومي")]
    [InlineData("Which programmes start in 2026?", "Which programmes start in 2026?", "which programmes start in 2026")]
    public void An_unanswered_question_is_masked_and_keyed(string asked, string text, string key) =>
        AssistantToolbox.Unanswerable(asked).Should().Be((text, key));
}
