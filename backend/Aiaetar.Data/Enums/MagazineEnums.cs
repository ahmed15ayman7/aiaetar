namespace Aiaetar.Data.Enums;

// An issue is prepared in the dashboard, scheduled for a Cairo date and time, and published by the editor-in-chief.
public enum MagazineIssueStatus
{
    Draft = 1,
    Scheduled = 2,
    Published = 3,
}

// An article belongs to an issue when it is scheduled into one; it has its own web page either way.
public enum MagazineArticleStatus
{
    Draft = 1,
    Published = 2,
}
