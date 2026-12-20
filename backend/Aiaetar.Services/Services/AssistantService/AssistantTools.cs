namespace Aiaetar.Services.Services.AssistantService;

// The only reads of the system a live answer may make. Each goes through the same public API the site uses.
public static class AssistantTools
{
    public const string Verify = "verify";
    public const string Programs = "programs";
    public const string Cohorts = "cohorts";
    public const string Magazine = "magazine";
    public const string Badge = "badge";

    public static readonly IReadOnlySet<string> All = new HashSet<string> { Verify, Programs, Cohorts, Magazine, Badge };
}
