using System.Text.RegularExpressions;

using Npgsql;

namespace Aiaetar.WebAPI.Helpers;

// Scaffold edge case 1: configured ConnectionStrings:AiaetarDB first, then DATABASE_URL (Coolify-style URI).
public static partial class ConnectionStringResolver
{
    public static string Resolve(IConfiguration configuration)
    {
        var configured = configuration.GetConnectionString("AiaetarDB");
        var databaseUrl = configuration["DATABASE_URL"];

        var raw = !string.IsNullOrWhiteSpace(configured) ? configured
            : !string.IsNullOrWhiteSpace(databaseUrl) ? FromUri(databaseUrl)
            : throw new InvalidOperationException(
                "No database connection string. Set ConnectionStrings:AiaetarDB (dotnet user-secrets locally) or DATABASE_URL.");

        return Pooled(raw);
    }

    private static string Pooled(string raw)
    {
        var builder = new NpgsqlConnectionStringBuilder(raw);
        if (!raw.Contains("Minimum Pool Size", StringComparison.OrdinalIgnoreCase))
            builder.MinPoolSize = 5;
        if (!raw.Contains("Maximum Pool Size", StringComparison.OrdinalIgnoreCase))
            builder.MaxPoolSize = 100;

        return builder.ConnectionString;
    }

    // The test environment's database (ConnectionStrings:AiaetarTestDB). Not set: there is no test environment.
    public static string? ResolveTest(IConfiguration configuration) =>
        configuration.GetConnectionString("AiaetarTestDB") is { Length: > 0 } test ? Pooled(test) : null;

    public static string Mask(string connectionString) => PasswordPattern().Replace(connectionString, "$1=*****");

    private static string FromUri(string url)
    {
        var uri = new Uri(url);
        var userInfo = uri.UserInfo.Split(':', 2);
        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.Port > 0 ? uri.Port : 5432,
            Database = uri.AbsolutePath.TrimStart('/'),
            Username = Uri.UnescapeDataString(userInfo[0]),
            Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : null,
        };
        return builder.ConnectionString;
    }

    [GeneratedRegex("(Password|Pwd)=[^;]*", RegexOptions.IgnoreCase)]
    private static partial Regex PasswordPattern();
}
