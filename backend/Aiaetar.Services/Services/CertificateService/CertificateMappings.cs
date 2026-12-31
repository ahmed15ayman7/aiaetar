using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.CertificateService.Dtos;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.CertificateService;

public static class CertificateMappings
{
    public static CertificateVersion? Pending(this Certificate c) =>
        c.Versions.FirstOrDefault(v => v.State == CertificateVersionState.PendingApproval);

    public static CertificateVersion Latest(this Certificate c) => c.Versions.OrderByDescending(v => v.Number).First();

    // What the world sees: the approved version, or the latest one while nothing is approved yet.
    public static CertificateVersion Shown(this Certificate c) =>
        c.Versions.FirstOrDefault(v => v.Number == c.CurrentVersion && v.State == CertificateVersionState.Approved) ?? c.Latest();

    // Expired isn't stored: an issued certificate past its ExpiresAt.
    public static string EffectiveStatus(this Certificate c, DateTime now) => c.Status switch
    {
        CertificateStatus.Revoked => "Revoked",
        CertificateStatus.Suspended => "Suspended",
        CertificateStatus.Issued => c.ExpiresAt < now ? "Expired" : "Issued",
        _ => c.Latest().State switch
        {
            CertificateVersionState.PendingApproval => "PendingApproval",
            CertificateVersionState.Returned => "Returned",
            _ => "Draft",
        },
    };

    public static CertificateProfileDto ToProfileDto(this Certificate c, DateTime now)
    {
        var shown = c.Shown();
        var pending = c.Pending();
        return new CertificateProfileDto
        {
            Id = c.Id,
            Serial = c.Serial,
            TemplateCode = c.Template?.Code ?? string.Empty,
            TemplateName = c.Template is null ? string.Empty : LocalizedText.Pick(c.Template.Name, c.Template.NameAr),
            HolderName = LocalizedText.Pick(shown.HolderName, shown.HolderNameAr),
            ProgramTitle = shown.ProgramTitle is null ? null : LocalizedText.Pick(shown.ProgramTitle, shown.ProgramTitleAr),
            Status = c.EffectiveStatus(now),
            CurrentVersion = c.CurrentVersion,
            HasPendingVersion = pending is not null,
            Warnings = (pending ?? shown).Warnings,
            IssuedAt = c.IssuedAt,
            ExpiresAt = c.ExpiresAt,
            SubmittedAt = pending?.SubmittedAt,
        };
    }

    public static CertificateDetailsDto ToDetailsDto(this Certificate c, DateTime now, UrlSettings urls) => new()
    {
        Id = c.Id,
        Serial = c.Serial,
        VerifyCode = c.VerifyCode,
        VerifyUrl = c.VerifyCode is null ? null : urls.SiteLink($"verify/{c.VerifyCode}"),
        TemplateCode = c.Template?.Code ?? string.Empty,
        TemplateName = c.Template is null ? string.Empty : LocalizedText.Pick(c.Template.Name, c.Template.NameAr),
        HolderType = c.FacilityId is null ? "Person" : "Facility",
        PersonId = c.PersonId,
        FacilityId = c.FacilityId,
        EnrollmentId = c.EnrollmentId,
        Status = c.EffectiveStatus(now),
        CurrentVersion = c.CurrentVersion,
        IssuedAt = c.IssuedAt,
        ExpiresAt = c.ExpiresAt,
        SuspensionReason = c.SuspensionReason?.ToString(),
        SuspendedAt = c.SuspendedAt,
        RevocationReason = c.RevocationReason?.ToString(),
        RevokedAt = c.RevokedAt,
        Versions = c.Versions.OrderBy(v => v.Number).Select(v => new CertificateVersionDto
        {
            Number = v.Number,
            State = v.State.ToString(),
            HolderName = v.HolderName,
            HolderNameAr = v.HolderNameAr,
            ProgramTitle = v.ProgramTitle,
            ProgramTitleAr = v.ProgramTitleAr,
            Hours = v.Hours,
            StartDate = v.StartDate,
            EndDate = v.EndDate,
            Fields = v.Fields,
            Warnings = v.Warnings,
            EligibilityConfirmed = v.EligibilityConfirmed,
            CorrectionReason = v.CorrectionReason,
            SupportingDocumentRef = v.SupportingDocumentRef,
            SupportingDocumentFileId = v.SupportingDocumentFileId,
            SourceFileId = v.SourceFileId,
            SourceFileArId = v.SourceFileArId,
            HasPdfEn = v.PdfEnFileId is not null,
            PdfStatus = v.PdfStatus.ToString(),
            PdfSha256 = v.PdfSha256,
            PdfRenderedAt = v.PdfRenderedAt,
            PreparedById = v.PreparedById,
            PreparedAt = v.PreparedAt,
            SubmittedAt = v.SubmittedAt,
            DecidedById = v.DecidedById,
            DecidedAt = v.DecidedAt,
            OnBehalfOfId = v.OnBehalfOfId,
            ReturnReason = v.ReturnReason,
        }).ToList(),
        Events = c.Events.OrderBy(e => e.At).Select(e => new CertificateEventDto
        {
            Type = e.Type.ToString(),
            VersionNumber = e.VersionNumber,
            ActorId = e.ActorId,
            Reason = e.Reason,
            Note = e.Note,
            At = e.At,
        }).ToList(),
    };

    public static CertificateTemplateDto ToDto(this CertificateTemplate t) => new()
    {
        Code = t.Code,
        TypeCode = t.TypeCode,
        Name = LocalizedText.Pick(t.Name, t.NameAr),
        HolderKind = t.HolderKind.ToString(),
        RequiresEnrollment = t.RequiresEnrollment,
        ValidityMonths = t.ValidityMonths,
        Phase = t.Phase,
        IsActive = t.IsActive,
        Wording = new CertificateWordingDto
        {
            Title = t.NameAr ?? t.Name,
            TitleEn = t.Name,
            Intro = t.Intro,
            Lead = t.Lead,
            Subject = t.Subject,
            Tail = t.Tail,
        },
        Fields = t.Fields.Select(key => new TemplateFieldDto
        {
            Key = key,
            Label = TemplateCatalog.FieldLabels.TryGetValue(key, out var label) ? LocalizedText.Pick(label.En, label.Ar) : key,
        }).ToList(),
    };
}
