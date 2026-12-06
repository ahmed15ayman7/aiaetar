using System.Net;

using Aiaetar.WebAPI.Helpers;

using Microsoft.AspNetCore.Http;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

// Rate limits, the human-check counter and the audit trail all key on this address. Getting it wrong once made every
// visitor of the public site share one bucket, so the two paths and the spoofing case are pinned here.
public class ClientAddressTests
{
    private static readonly string[] Networks = ["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"];

    static ClientAddressTests() => ClientAddress.Initialize(Networks);

    private static HttpContext Request(string peer, string? clientHeader = null)
    {
        var context = new DefaultHttpContext();
        context.Connection.RemoteIpAddress = IPAddress.Parse(peer);
        if (clientHeader is not null)
            context.Request.Headers[ClientAddress.Header] = clientHeader;
        return context;
    }

    [Fact]
    public void A_visitor_reaching_the_api_through_the_proxy_is_taken_as_they_are()
    {
        // UseForwardedHeaders has already replaced the proxy's address with the visitor's public one.
        ClientAddress.Resolve(Request("203.0.113.7")).Should().Be("203.0.113.7");
    }

    [Fact]
    public void The_sites_own_server_names_the_visitor_and_is_believed()
    {
        ClientAddress.Resolve(Request("172.18.0.4", "198.51.100.9")).Should().Be("198.51.100.9");
    }

    [Fact]
    public void A_header_from_outside_the_network_is_ignored()
    {
        // Otherwise anyone could pick their own rate-limit bucket by sending the header themselves.
        ClientAddress.Resolve(Request("203.0.113.7", "198.51.100.9")).Should().Be("203.0.113.7");
    }

    [Fact]
    public void A_header_that_is_not_an_address_falls_back_to_the_peer()
    {
        ClientAddress.Resolve(Request("172.18.0.4", "not-an-address")).Should().Be("172.18.0.4");
    }

    [Fact]
    public void No_address_at_all_resolves_to_nothing_rather_than_a_shared_bucket()
    {
        var context = new DefaultHttpContext();

        ClientAddress.Resolve(context).Should().BeNull();
    }
}
