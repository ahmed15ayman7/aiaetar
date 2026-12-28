using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Settings;
using Aiaetar.Services.Services.BadgeService.Dtos;

namespace Aiaetar.Services.Services.BadgeService;

public static class BadgeMappings
{
    public static string TypeName(this BadgeType type) => type switch
    {
        BadgeType.Ims => "Integrated Management System",
        BadgeType.Iso9001 => "Quality Management",
        BadgeType.Iso14001 => "Environmental Management",
        BadgeType.Iso45001 => "Occupational Health and Safety",
        BadgeType.Iso22000 => "Food Safety Management",
        _ => "Completion of Qualification",
    };

    public static string TypeNameAr(this BadgeType type) => type switch
    {
        BadgeType.Ims => "نظام الإدارة المتكامل",
        BadgeType.Iso9001 => "إدارة الجودة",
        BadgeType.Iso14001 => "الإدارة البيئية",
        BadgeType.Iso45001 => "الصحة والسلامة المهنية",
        BadgeType.Iso22000 => "إدارة سلامة الغذاء",
        _ => "إتمام التأهيل",
    };

    public static BadgeProfileDto ToProfileDto(this Badge badge) => new()
    {
        Id = badge.Id,
        FacilityId = badge.FacilityId,
        FacilityName = LocalizedText.Pick(badge.Facility?.Name ?? string.Empty, badge.Facility?.NameAr),
        Type = badge.Type.ToString(),
        Number = badge.Number,
        Status = badge.Status.ToString(),
        ExpiresAt = badge.ExpiresAt,
        CompletedConditions = badge.Conditions.Count(c => c.CompletedAt is not null),
    };

    public static BadgeDetailsDto ToDetailsDto(this Badge badge, UrlSettings urls) => new()
    {
        Id = badge.Id,
        FacilityId = badge.FacilityId,
        FacilityName = badge.Facility?.Name ?? string.Empty,
        FacilityNameAr = badge.Facility?.NameAr ?? string.Empty,
        Type = badge.Type.ToString(),
        TypeName = badge.Type.TypeName(),
        Scope = badge.Scope,
        ScopeAr = badge.ScopeAr,
        Number = badge.Number,
        VerifyCode = badge.VerifyCode,
        VerifyUrl = badge.VerifyCode is null ? null : urls.SiteLink($"verify/badge/{badge.VerifyCode}"),
        Status = badge.Status.ToString(),
        CurrentVersion = badge.CurrentVersion,
        IssuedAt = badge.IssuedAt,
        ExpiresAt = badge.ExpiresAt,
        SuspensionReason = badge.SuspensionReason,
        WithdrawalRemovalDueAt = badge.RemovalDueAt,
        RemovalConfirmedAt = badge.RemovalConfirmedAt,
        Conditions = badge.Conditions.OrderBy(c => c.Position).Select(c => new BadgeConditionDto
        {
            Position = c.Position,
            Title = LocalizedText.Pick(c.Title, c.TitleAr),
            AttachmentFileId = c.AttachmentFileId,
            SubmittedFileId = c.SubmittedFileId,
            SubmittedAt = c.SubmittedAt,
            CompletedAt = c.CompletedAt,
            IsComplete = c.CompletedAt is not null && c.AttachmentFileId is not null,
        }).ToList(),
    };
}
