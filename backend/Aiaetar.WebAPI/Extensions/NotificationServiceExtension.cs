using Aiaetar.Services.BackgroundJobs;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Services.NotificationService;
using Aiaetar.Services.Settings;

namespace Aiaetar.WebAPI.Extensions;

public static class NotificationServiceExtension
{
    // Email: the outbox, its sender (SMTP, or .eml files in development), templates, scheduled emails and the jobs.
    public static IServiceCollection AddNotifications(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<EmailSettings>().Bind(configuration.GetSection(EmailSettings.SectionName))
            .ValidateDataAnnotations()
            .Validate(s => s.Provider is "Smtp" or "Pickup", "Email:Provider must be Smtp or Pickup.")
            .Validate(s => s.Provider != "Smtp" || !string.IsNullOrWhiteSpace(s.Host), "Email:Host is required for Smtp.")
            .Validate(s => Enum.TryParse<MailKit.Security.SecureSocketOptions>(s.Security, true, out _), "Email:Security must be Auto, StartTls, SslOnConnect or None.")
            .ValidateOnStart();
        services.AddOptions<PaymentSettings>().Bind(configuration.GetSection(PaymentSettings.SectionName));
        services.AddOptions<AssistantSettings>().Bind(configuration.GetSection(AssistantSettings.SectionName));

        services.AddSingleton<LinkTokens>();
        services.AddSingleton<MimeMessageFactory>();
        if (configuration.GetSection(EmailSettings.SectionName)[nameof(EmailSettings.Provider)] == "Smtp")
            services.AddSingleton<IEmailSender, SmtpEmailSender>();
        else
            services.AddSingleton<IEmailSender, PickupEmailSender>();

        services.AddScoped<INotificationService, NotificationService>();
        services.AddScoped<IEmailOutboxService, EmailOutboxService>();
        services.AddScoped<IEmailTemplateService, EmailTemplateService>();
        services.AddScoped<IEmailPreferenceService, EmailPreferenceService>();
        services.AddScoped<INotificationScheduler, NotificationScheduler>();
        services.AddHostedService<EmailDispatchJob>();
        services.AddHostedService<NotificationSchedulerJob>();

        // In-app notifications (the bell): rows plus the SignalR push. Retention is a setting, not a constant.
        services.AddOptions<InAppNotificationSettings>().Bind(configuration.GetSection(InAppNotificationSettings.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();
        services.AddScoped<IInAppNotificationService, InAppNotificationService>();
        services.AddHostedService<InAppNotificationRetentionJob>();
        return services;
    }
}
