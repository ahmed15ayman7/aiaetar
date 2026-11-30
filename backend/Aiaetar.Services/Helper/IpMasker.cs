using System.Net;
using System.Net.Sockets;

namespace Aiaetar.Services.Helper;

// Keeps the network, drops the host: enough for "from where" statistics, not enough to identify a person.
public static class IpMasker
{
    public static string? Mask(string? ip)
    {
        if (ip is null || !IPAddress.TryParse(ip, out var address))
            return null;
        if (address.IsIPv4MappedToIPv6)
            address = address.MapToIPv4();

        var bytes = address.GetAddressBytes();
        if (address.AddressFamily == AddressFamily.InterNetwork)
        {
            bytes[3] = 0; // /24
        }
        else
        {
            for (var i = 6; i < bytes.Length; i++)
                bytes[i] = 0; // /48
        }

        return new IPAddress(bytes).ToString();
    }
}
