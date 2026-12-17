namespace Aiaetar.Data.Enums;

// The one place a catalogue category becomes a website bucket. It is a default, not a rule: a program whose site
// category is set keeps it, and this only fills the gap for programs nobody classified by hand. Course and Workshop
// both land in Short because the site has no workshop bucket; Leadership and Engineering have no catalogue category
// of their own and are only ever reached by setting the site category explicitly.
public static class ProgramSiteCategories
{
    public static ProgramSiteCategory For(ProgramCategory category) => category switch
    {
        ProgramCategory.Diploma => ProgramSiteCategory.Diploma,
        ProgramCategory.Online => ProgramSiteCategory.Elearning,
        ProgramCategory.Course => ProgramSiteCategory.Short,
        ProgramCategory.Workshop => ProgramSiteCategory.Short,
        _ => ProgramSiteCategory.Short,
    };
}
