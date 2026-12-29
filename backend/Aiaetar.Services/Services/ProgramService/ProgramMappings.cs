using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Services.ProgramService;

public static class ProgramMappings
{
    public static ProgramProfileDto ToProfileDto(this TrainingProgram p) => new()
    {
        Id = p.Id,
        Code = p.Code,
        Title = LocalizedText.Pick(p.Title, p.TitleAr),
        Category = p.Category.ToString(),
        Status = p.Status.ToString(),
        Hours = p.Hours,
        ValidityMonths = p.ValidityMonths,
        Fee = p.Fee,
        Delivery = p.Delivery?.ToString(),
        Level = p.Level?.ToString(),
        SiteCategory = p.SiteCategoryForSite().ToString(),
        ImagePath = p.ImagePath,
    };

    // The site's bucket: what was set by hand, or the catalogue category's default. One place, so a program is never
    // unplaceable on the site and the fallback is not repeated at each call site.
    public static ProgramSiteCategory SiteCategoryForSite(this TrainingProgram p) =>
        p.SiteCategory ?? ProgramSiteCategories.For(p.Category);

    public static ProgramDetailsDto ToDetailsDto(this TrainingProgram p) => new()
    {
        Id = p.Id,
        Code = p.Code,
        DisplayTitle = LocalizedText.Pick(p.Title, p.TitleAr),
        Title = p.Title,
        TitleAr = p.TitleAr,
        Description = p.Description,
        DescriptionAr = p.DescriptionAr,
        Category = p.Category.ToString(),
        Status = p.Status.ToString(),
        Hours = p.Hours,
        ValidityMonths = p.ValidityMonths,
        Fee = p.Fee,
        Delivery = p.Delivery?.ToString(),
        Level = p.Level?.ToString(),
        SiteCategory = p.SiteCategoryForSite().ToString(),
        ImagePath = p.ImagePath,
        Modules = p.Modules.OrderBy(m => m.Order).Select(m => new ProgramModuleDetailsDto
        {
            Order = m.Order,
            Title = m.Title,
            TitleAr = m.TitleAr,
            Hours = m.Hours,
            Objectives = m.Objectives,
            ObjectivesAr = m.ObjectivesAr,
        }).ToList(),
    };

    public static decimal EffectiveFee(this Cohort cohort) =>
        cohort.Type == CohortType.Contract ? 0 : cohort.Fee ?? cohort.Program?.Fee ?? 0;

    public static CohortProfileDto ToProfileDto(this Cohort c, int enrolledCount) => new()
    {
        Id = c.Id,
        Code = c.Code,
        ProgramId = c.ProgramId,
        ProgramCode = c.Program?.Code ?? string.Empty,
        ProgramTitle = c.Program is null ? string.Empty : LocalizedText.Pick(c.Program.Title, c.Program.TitleAr),
        Type = c.Type.ToString(),
        Status = c.Status.ToString(),
        StartDate = c.StartDate,
        EndDate = c.EndDate,
        Location = c.Location is null ? null : LocalizedText.Pick(c.Location, c.LocationAr),
        Fee = c.EffectiveFee(),
        Capacity = c.Capacity,
        EnrolledCount = enrolledCount,
        FacilityId = c.FacilityId,
        FacilityName = c.FacilityName is null ? null : LocalizedText.Pick(c.FacilityName, c.FacilityNameAr),
        ContractPaid = c.ContractPaid,
        ContractAmount = c.ContractAmount,
        ContractReceiptRef = c.ContractReceiptRef,
        ContractReceiptFileId = c.ContractReceiptFileId,
        ContractReceiptAt = c.ContractReceiptAt,
    };

    public static CohortDetailsDto ToDetailsDto(this Cohort c, int enrolledCount) => new()
    {
        Id = c.Id,
        Code = c.Code,
        ProgramId = c.ProgramId,
        ProgramCode = c.Program?.Code ?? string.Empty,
        ProgramTitle = c.Program is null ? string.Empty : LocalizedText.Pick(c.Program.Title, c.Program.TitleAr),
        Type = c.Type.ToString(),
        Status = c.Status.ToString(),
        StartDate = c.StartDate,
        EndDate = c.EndDate,
        Location = c.Location,
        LocationAr = c.LocationAr,
        FacilityName = c.FacilityName,
        FacilityNameAr = c.FacilityNameAr,
        Capacity = c.Capacity,
        FeeOverride = c.Fee,
        EffectiveFee = c.EffectiveFee(),
        EnrolledCount = enrolledCount,
        FacilityId = c.FacilityId,
        ContractReceiptRef = c.ContractReceiptRef,
        ContractReceiptFileId = c.ContractReceiptFileId,
        ContractReceiptAt = c.ContractReceiptAt,
        ContractReceiptRejection = c.ContractReceiptRejection,
        ContractAmount = c.ContractAmount,
        ContractPaid = c.ContractPaid,
        ContractPaymentRef = c.ContractPaymentRef,
        ContractPaymentConfirmedAt = c.ContractPaymentConfirmedAt,
        Trainers = c.Trainers.Where(t => t.Person is not null).Select(t => new CohortTrainerDto
        {
            PersonId = t.PersonId,
            Name = LocalizedText.Pick(t.Person!.FullName, t.Person.FullNameAr),
        }).OrderBy(t => t.Name).ToList(),
    };

    public static bool AmountDiffers(this Enrollment e) => e.PaidAmount is { } paid && paid != e.AmountDue;

    public static bool EligibleForCertificate(this Enrollment e) =>
        e.PaymentStatus == PaymentStatus.Confirmed && e.Status != EnrollmentStatus.Withdrawn;

    public static EnrollmentProfileDto ToProfileDto(this Enrollment e) => new()
    {
        Id = e.Id,
        PersonId = e.PersonId,
        PersonName = e.Person is null ? string.Empty : LocalizedText.Pick(e.Person.FullName, e.Person.FullNameAr),
        CohortId = e.CohortId,
        CohortCode = e.Cohort?.Code ?? string.Empty,
        ProgramTitle = e.Cohort?.Program is null ? string.Empty : LocalizedText.Pick(e.Cohort.Program.Title, e.Cohort.Program.TitleAr),
        CohortType = e.Cohort?.Type.ToString() ?? string.Empty,
        Status = e.Status.ToString(),
        PaymentStatus = e.PaymentStatus.ToString(),
        AmountDue = e.AmountDue,
        DiscountAmount = e.DiscountAmount,
        PaidAmount = e.PaidAmount,
        AmountDiffers = e.AmountDiffers(),
        PaymentRef = e.PaymentRef,
        ReceiptSubmittedAt = e.ReceiptSubmittedAt,
        ReceiptFileId = e.ReceiptFileId,
        CreatedAt = e.CreatedAt,
    };

    public static EnrollmentDetailsDto ToDetailsDto(this Enrollment e) => new()
    {
        Id = e.Id,
        PersonId = e.PersonId,
        PersonName = e.Person is null ? string.Empty : LocalizedText.Pick(e.Person.FullName, e.Person.FullNameAr),
        CohortId = e.CohortId,
        CohortCode = e.Cohort?.Code ?? string.Empty,
        ProgramTitle = e.Cohort?.Program is null ? string.Empty : LocalizedText.Pick(e.Cohort.Program.Title, e.Cohort.Program.TitleAr),
        CohortType = e.Cohort?.Type.ToString() ?? string.Empty,
        Status = e.Status.ToString(),
        PaymentStatus = e.PaymentStatus.ToString(),
        Fee = e.Fee,
        DiscountAmount = e.DiscountAmount,
        DiscountReason = e.DiscountReason,
        AmountDue = e.AmountDue,
        PaidAmount = e.PaidAmount,
        AmountDiffers = e.AmountDiffers(),
        PaymentRef = e.PaymentRef,
        ReceiptSubmittedAt = e.ReceiptSubmittedAt,
        ReceiptFileId = e.ReceiptFileId,
        ReceiptLinkExpiresAt = e.ReceiptLinkTokenHash is null ? null : e.ReceiptLinkExpiresAt,
        PaymentDecidedAt = e.PaymentDecidedAt,
        PaymentRejectionReason = e.PaymentRejectionReason,
        CompletedAt = e.CompletedAt,
        ExternalRef = e.ExternalRef,
        CreatedAt = e.CreatedAt,
        EligibleForCertificate = e.EligibleForCertificate(),
    };
}
