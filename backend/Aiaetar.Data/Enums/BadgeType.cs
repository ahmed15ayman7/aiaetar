namespace Aiaetar.Data.Enums;

// The six qualification badges in the policy guide. The standard code is what the badge number carries
// (BDG-QMS-2026-00012).
public enum BadgeType
{
    Ims,
    Iso9001,
    Iso14001,
    Iso45001,
    Iso22000,
    QualificationCompleted,
}

public static class BadgeTypeCodes
{
    public static string Code(this BadgeType type) => type switch
    {
        BadgeType.Ims => "IMS",
        BadgeType.Iso9001 => "QMS",
        BadgeType.Iso14001 => "EMS",
        BadgeType.Iso45001 => "OHS",
        BadgeType.Iso22000 => "FSMS",
        _ => "QLF",
    };
}
