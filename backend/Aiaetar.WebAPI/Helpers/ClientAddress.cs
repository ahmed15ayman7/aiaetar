using System.Net;

namespace Aiaetar.WebAPI.Helpers;

// Who the visitor is, for rate limits, the failure counter behind the human check, and the audit trail.
//
// Two ways a request reaches this API:
//   1. Straight from the internet through Coolify's proxy. UseForwardedHeaders resolves the visitor from
//      X-Forwarded-For, and because only one hop is trusted (ForwardLimit 1) a client cannot prepend a fake entry:
//      the proxy appends the address it actually saw, and that is the one taken.
//   2. From the public site's own server, which calls this API from inside the network. That request carries two
//      hops - the proxy, then the site's container - so the resolved address would be the container, and every
//      visitor of the site would share one bucket. The site therefore sends the visitor's address in
//      X-Client-IP, and it is believed only when the resolved peer is a private address, i.e. another container.
//      A request from outside can never satisfy that: its resolved address is the visitor's own public one.
public static class ClientAddress
{
    public const string Header = "X-Client-IP";

    private static IPNetwork[] _trustedPeers = [];

    // Called once at startup with the same private networks ForwardedHeaders trusts.
    public static void Initialize(IEnumerable<string> networks) =>
        _trustedPeers = networks.Select(IPNetwork.Parse).ToArray();

    public static string? Resolve(HttpContext context)
    {
        var peer = context.Connection.RemoteIpAddress;
        if (peer is null)
            return null;

        // A container in the trusted networks is the site's own server, so its header names the visitor.
        if (IsTrustedPeer(peer)
            && context.Request.Headers[Header].ToString() is { Length: > 0 } forwarded
            && IPAddress.TryParse(forwarded.Trim(), out var visitor))
            return visitor.ToString();

        return peer.ToString();
    }

    private static bool IsTrustedPeer(IPAddress address) =>
        _trustedPeers.Any(network => network.Contains(address));
}
