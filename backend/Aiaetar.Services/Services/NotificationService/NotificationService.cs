using System.Globalization;

using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.IdentitySpecifications;
using Aiaetar.Repository.Specifications.NotificationSpecifications;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.SettingsService;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.NotificationService;

public class NotificationService(
    IUnitOfWork unitOfWork,
    LinkTokens linkTokens,
    IOptions<EmailSettings> emailOptions,
    IOptions<UrlSettings> urlOptions,
    ISystemSettingsService systemSettings,
    IOptions<PaymentSettings> paymentOptions,
    TimeProvider timeProvider,
    ILogger<NotificationService> logger) : INotificationService
{
    private static readonly TimeSpan NotMeLifetime = TimeSpan.FromDays(7);
    private static readonly TimeSpan LostCertificatesLifetime = TimeSpan.FromHours(24);

    private EmailSettings Email => emailOptions.Value;
    private UrlSettings Urls => urlOptions.Value;

    public Task QueueRegistrationAsync(Enrollment enrollment, Cohort cohort, Person person, string? uploadUrl, DateTime? linkExpiresAt)
    {
        var values = TraineeValues(person)
            .Set("program", cohort.Program?.TitleAr, cohort.Program?.Title)
            .Set("cohortCode", cohort.Code)
            .Set("startDate", DateText.Ar(cohort.StartDate), DateText.En(cohort.StartDate))
            .Set("endDate", DateText.Ar(cohort.EndDate), DateText.En(cohort.EndDate))
            .Set("location", cohort.LocationAr ?? cohort.Location, cohort.Location ?? cohort.LocationAr);

        if (cohort.Type == CohortType.Contract)
        {
            values.Set("facility", cohort.FacilityNameAr ?? cohort.FacilityName, cohort.FacilityName ?? cohort.FacilityNameAr);
            return QueueForPersonAsync(EmailTemplateCatalog.RegistrationConfirmationContract, person, values, enrollment.Id);
        }

        values.Set("amount", Money(enrollment.AmountDue))
            .Set("instapayNumber", paymentOptions.Value.InstaPayNumber)
            .Set("instapayName", paymentOptions.Value.InstaPayAccountName)
            .Set("uploadUrl", uploadUrl)
            .Set("linkExpiresAt", linkExpiresAt is { } expires ? DateText.Ar(CairoTime.FromUtc(expires)) : null,
                linkExpiresAt is { } expiresEn ? DateText.En(CairoTime.FromUtc(expiresEn)) : null);
        return QueueForPersonAsync(EmailTemplateCatalog.RegistrationConfirmation, person, values, enrollment.Id);
    }

    public Task QueuePaymentConfirmedAsync(Enrollment enrollment)
    {
        var decided = CairoTime.FromUtc(enrollment.PaymentDecidedAt ?? Now);
        var values = TraineeValues(enrollment.Person!)
            .Set("program", enrollment.Cohort?.Program?.TitleAr, enrollment.Cohort?.Program?.Title)
            .Set("amount", Money(enrollment.PaidAmount ?? enrollment.AmountDue))
            .Set("reference", enrollment.PaymentRef)
            .Set("confirmedAt", DateText.Ar(decided), DateText.En(decided));
        return QueueForPersonAsync(EmailTemplateCatalog.PaymentConfirmed, enrollment.Person!, values, enrollment.Id);
    }

    public Task QueuePaymentRejectedAsync(Enrollment enrollment, string uploadUrl, DateTime linkExpiresAt)
    {
        var expires = CairoTime.FromUtc(linkExpiresAt);
        var values = TraineeValues(enrollment.Person!)
            .Set("program", enrollment.Cohort?.Program?.TitleAr, enrollment.Cohort?.Program?.Title)
            .Set("reason", enrollment.PaymentRejectionReason)
            .Set("uploadUrl", uploadUrl)
            .Set("linkExpiresAt", DateText.Ar(expires), DateText.En(expires));
        return QueueForPersonAsync(EmailTemplateCatalog.PaymentRejected, enrollment.Person!, values, enrollment.Id);
    }

    public Task QueueCohortReminderAsync(Enrollment enrollment)
    {
        var cohort = enrollment.Cohort!;
        var values = TraineeValues(enrollment.Person!)
            .Set("program", cohort.Program?.TitleAr, cohort.Program?.Title)
            .Set("startDate", DateText.Ar(cohort.StartDate), DateText.En(cohort.StartDate))
            .Set("location", cohort.LocationAr ?? cohort.Location, cohort.Location ?? cohort.LocationAr);
        return QueueForPersonAsync(EmailTemplateCatalog.CohortReminder, enrollment.Person!, values, enrollment.Id);
    }

    public async Task QueueCertificateReadyAsync(Certificate certificate, CertificateVersion version, StoredFile pdf)
    {
        // These emails are worded to a trainee; a facility's certificate is handed over by the officer.
        if (certificate.Person is not { } person)
        {
            logger.LogInformation("No certificate email for {CertificateId}: the holder is a facility", certificate.Id);
            return;
        }

        var values = TraineeValues(person, version.HolderName, version.HolderNameAr)
            .Set("program", TitleAr(certificate, version), TitleEn(certificate, version))
            .Set("serial", certificate.Serial)
            .Set("verifyUrl", (await systemSettings.GetEffectiveAsync()).VerifyUrl(certificate.VerifyCode!));
        var key = version.Number > 1 ? EmailTemplateCatalog.CertificateCorrected : EmailTemplateCatalog.CertificateReady;

        // Related to the version, so a re-rendered PDF (a retry) doesn't send the email twice.
        await QueueForPersonAsync(key, person, values, version.Id,
            attachment: (pdf.Id, $"{certificate.Serial}{(version.Number > 1 ? $"-v{version.Number}" : string.Empty)}.pdf"));
    }

    public Task QueueExpiryReminderAsync(Certificate certificate)
    {
        if (certificate.Person is not { } person)
            return Task.CompletedTask; // a facility, as above

        var version = certificate.Shown();
        var expires = CairoTime.FromUtc(certificate.ExpiresAt!.Value);
        var values = TraineeValues(person, version.HolderName, version.HolderNameAr)
            .Set("program", TitleAr(certificate, version), TitleEn(certificate, version))
            .Set("serial", certificate.Serial)
            .Set("expiresAt", DateText.Ar(expires), DateText.En(expires))
            .Set("contactUrl", Urls.SiteLink("contact"));
        return QueueForPersonAsync(EmailTemplateCatalog.ExpiryReminder, person, values, certificate.Id);
    }

    public Task QueueLostCertificatesAsync(Person person)
    {
        var token = linkTokens.Create(LinkTokens.LostCertificates, person.Id, LostCertificatesLifetime);
        var values = TraineeValues(person).Set("listUrl", Urls.SiteLink($"verify/holder/{token}"));
        return QueueForPersonAsync(EmailTemplateCatalog.LostCertificates, person, values, relatedId: null);
    }

    public Task QueueDailyDigestAsync(User recipient, int pendingCertificates, int pendingReceipts, DateTime? oldestSince)
    {
        var oldest = oldestSince is { } since ? CairoTime.FromUtc(since) : (DateTime?)null;
        var values = StaffValues(recipient)
            .Set("pendingCertificates", pendingCertificates.ToString(CultureInfo.InvariantCulture))
            .Set("pendingReceipts", pendingReceipts.ToString(CultureInfo.InvariantCulture))
            .Set("oldestSince", oldest is { } a ? DateText.Ar(a) : null, oldest is { } e ? DateText.En(e) : null)
            .Set("dashboardUrl", Urls.Admin.TrimEnd('/'));
        return QueueForUserAsync(EmailTemplateCatalog.DailyDigest, recipient, values);
    }

    public Task QueueSecurityAlertAsync(User recipient, SecurityEvent securityEvent, string? subjectName, User? actor, string? device)
    {
        var at = CairoTime.FromUtc(Now);
        var (eventAr, eventEn) = Describe(securityEvent, subjectName);
        var values = StaffValues(recipient)
            .Set("event", eventAr, eventEn)
            .Set("at", $"{DateText.Ar(at)}، {at:HH:mm} (القاهرة)", $"{DateText.En(at)}, {at:HH:mm} (Cairo)");

        if (actor is null || actor.Id == recipient.Id)
        {
            var token = linkTokens.Create(LinkTokens.NotMe, recipient.Id, NotMeLifetime);
            values.Set("device", device ?? "—").Set("notMeUrl", Urls.AdminLink($"not-me?token={Uri.EscapeDataString(token)}"));
            return QueueForUserAsync(EmailTemplateCatalog.SecurityAlert, recipient, values);
        }

        values.Set("actor", actor.FullNameAr ?? actor.FullName, actor.FullName);
        return QueueForUserAsync(EmailTemplateCatalog.SecurityNotice, recipient, values);
    }

    public async Task QueueSecurityNoticeAsync(SecurityEvent securityEvent, string subjectName, Guid actorId, Guid? affectedUserId)
    {
        var users = unitOfWork.Repository<User, Guid>();
        var recipients = (await users.ListAllWithSpecAsync(UserWithSpecs.ActiveInRole(RoleTemplates.Ceo))).ToList();
        if (affectedUserId is { } affected && recipients.All(u => u.Id != affected) && await users.GetByIdAsync(affected) is { } affectedUser)
            recipients.Add(affectedUser);

        var actor = await users.GetByIdAsync(actorId);
        foreach (var recipient in recipients)
            await QueueSecurityAlertAsync(recipient, securityEvent, subjectName, actor, device: null);
    }

    public Task QueueInvitationAsync(User user, string token) =>
        QueueForUserAsync(EmailTemplateCatalog.UserInvitation, user,
            StaffValues(user).Set("actionUrl", Urls.AdminLink($"set-password?user={user.Id}&token={Uri.EscapeDataString(token)}")));

    public Task QueuePasswordResetAsync(User user, string token) =>
        QueueForUserAsync(EmailTemplateCatalog.PasswordReset, user,
            StaffValues(user).Set("actionUrl", Urls.AdminLink($"reset-password?user={user.Id}&token={Uri.EscapeDataString(token)}")));

    private static (string Ar, string En) Describe(SecurityEvent securityEvent, string? subject) => securityEvent switch
    {
        SecurityEvent.NewDeviceSignIn => ("تسجيل دخول من جهاز جديد", "A sign-in from a new device"),
        SecurityEvent.PermissionsChanged => ($"تغيير صلاحيات حساب {subject}", $"The permissions of {subject}'s account changed"),
        SecurityEvent.CertificateRevoked => ($"إلغاء الشهادة {subject}", $"Certificate {subject} revoked"),
        SecurityEvent.DelegationStarted => ($"تفويض اعتماد الشهادات إلى {subject}", $"Certificate approval delegated to {subject}"),
        _ => throw new ArgumentOutOfRangeException(nameof(securityEvent)),
    };

    private async Task QueueForPersonAsync(string key, Person person, EmailValues values, Guid? relatedId,
        (Guid FileId, string Name)? attachment = null)
    {
        if (string.IsNullOrWhiteSpace(person.Email))
        {
            logger.LogInformation("No {TemplateKey} email for person {PersonId}: no email address", key, person.Id);
            return;
        }

        var definition = EmailTemplateCatalog.Get(key);
        var unsubscribe = definition.OptOutApplies
            ? Urls.ApiLink($"api/v1/public/email/unsubscribe/{linkTokens.Create(LinkTokens.Unsubscribe, person.Id)}")
            : null;
        var message = await BuildAsync(definition, person.Email, person.FullNameAr ?? person.FullName, values, englishFirst: false, unsubscribe);
        message.PersonId = person.Id;
        message.RelatedId = relatedId;
        message.AttachmentFileId = attachment?.FileId;
        message.AttachmentName = attachment?.Name;

        // Scope: no trainee messages to someone who unsubscribed, except the certificate itself. Kept as Skipped
        // so the log shows why nothing went out.
        if (definition.OptOutApplies && person.EmailOptOut)
        {
            message.Status = EmailStatus.Skipped;
            message.LastError = "Recipient unsubscribed";
            message.HtmlBody = null;
            message.TextBody = null;
        }

        await unitOfWork.Repository<EmailMessage, Guid>().AddAsync(message);
        logger.LogInformation("Queued {TemplateKey} email {MessageId} for person {PersonId} ({Status})", key, message.Id, person.Id, message.Status);
    }

    private async Task QueueForUserAsync(string key, User user, EmailValues values)
    {
        if (string.IsNullOrWhiteSpace(user.Email))
            return;

        var message = await BuildAsync(EmailTemplateCatalog.Get(key), user.Email, user.FullNameAr ?? user.FullName, values,
            englishFirst: user.PreferredLanguage == PreferredLanguage.En, unsubscribeUrl: null);
        message.UserId = user.Id;
        await unitOfWork.Repository<EmailMessage, Guid>().AddAsync(message);
        logger.LogInformation("Queued {TemplateKey} email {MessageId} for user {UserId}", key, message.Id, user.Id);
    }

    private async Task<EmailMessage> BuildAsync(EmailTemplateDefinition definition, string to, string? toName, EmailValues values,
        bool englishFirst, string? unsubscribeUrl)
    {
        var stored = await unitOfWork.Repository<EmailTemplate, Guid>().GetByIdWithSpecAsync(new EmailTemplateWithSpecs(definition.Key));
        var content = stored is null
            ? new EmailContent(definition.SubjectAr, definition.SubjectEn, definition.BodyAr, definition.BodyEn, definition.ButtonAr, definition.ButtonEn)
            : new EmailContent(stored.SubjectAr, stored.SubjectEn, stored.BodyAr, stored.BodyEn, stored.ButtonAr, stored.ButtonEn);
        var buttonUrl = definition.ButtonUrl is null ? null : values.Get(definition.ButtonUrl);
        var rendered = EmailRenderer.Render(content, values, englishFirst, buttonUrl,
            new EmailFooter(Email.InstituteAddress, Email.ContactEmail, unsubscribeUrl));

        var now = Now;
        return new EmailMessage
        {
            TemplateKey = definition.Key,
            ToAddress = to.Trim(),
            ToName = toName,
            Subject = rendered.Subject.Length > 300 ? rendered.Subject[..300] : rendered.Subject,
            HtmlBody = rendered.Html,
            TextBody = rendered.Text,
            UnsubscribeUrl = unsubscribeUrl,
            Priority = definition.Priority,
            NextAttemptAt = now,
            CreatedAt = now,
            UpdatedAt = now,
        };
    }

    private static EmailValues TraineeValues(Person person, string? nameEn = null, string? nameAr = null) =>
        new EmailValues().Set("name", nameAr ?? person.FullNameAr ?? person.FullName, nameEn ?? person.FullName);

    private static EmailValues StaffValues(User user) =>
        new EmailValues().Set("name", user.FullNameAr ?? user.FullName, user.FullName);

    private static string? TitleAr(Certificate c, CertificateVersion v) =>
        v.ProgramTitleAr ?? v.ProgramTitle ?? c.Template?.NameAr ?? c.Template?.Name;

    private static string? TitleEn(Certificate c, CertificateVersion v) => v.ProgramTitle ?? c.Template?.Name;


    private static string Money(decimal amount) => amount.ToString("#,0.##", CultureInfo.InvariantCulture);

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;
}
