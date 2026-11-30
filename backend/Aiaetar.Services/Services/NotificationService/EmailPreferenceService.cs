using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.NotificationService.Dtos;

namespace Aiaetar.Services.Services.NotificationService;

public class EmailPreferenceService(
    IUnitOfWork unitOfWork,
    LinkTokens linkTokens,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<EmailPreferenceService> logger) : IEmailPreferenceService
{
    public async Task<ServiceResult<EmailSubscriptionDto>> GetAsync(string token)
    {
        var person = await FindAsync(token);
        return person is null ? Invalid() : ServiceResult<EmailSubscriptionDto>.Ok(ToDto(person));
    }

    // Idempotent: a second click (or a mail scanner following the one-click link) changes nothing.
    public async Task<ServiceResult<EmailSubscriptionDto>> UnsubscribeAsync(string token)
    {
        var person = await FindAsync(token);
        if (person is null)
            return Invalid();

        if (!person.EmailOptOut)
        {
            person.EmailOptOut = true;
            person.EmailOptOutAt = timeProvider.GetUtcNow().UtcDateTime;
            person.UpdatedAt = person.EmailOptOutAt.Value;
            await unitOfWork.SaveChangesAsync();
            logger.LogInformation("Person {PersonId} unsubscribed from emails", person.Id);
        }

        return ServiceResult<EmailSubscriptionDto>.Ok(ToDto(person), localizer["Notifications.Unsubscribed"]);
    }

    private async Task<Person?> FindAsync(string token) =>
        linkTokens.Read(LinkTokens.Unsubscribe, token) is { } id ? await unitOfWork.Repository<Person, Guid>().GetByIdAsync(id) : null;

    private ServiceResult<EmailSubscriptionDto> Invalid()
    {
        logger.LogWarning("Unsubscribe link refused");
        return ServiceResult<EmailSubscriptionDto>.NotFound(localizer["Notifications.LinkInvalid"], "Notifications.LinkInvalid");
    }

    private static EmailSubscriptionDto ToDto(Person p) => new() { EmailMasked = Mask(p.Email), Unsubscribed = p.EmailOptOut };

    // "omar.farhat@example.com" → "om••••@example.com"
    private static string Mask(string? email)
    {
        if (string.IsNullOrWhiteSpace(email) || email.IndexOf('@') is var at && at < 1)
            return "—";
        return $"{email[..Math.Min(2, at)]}••••{email[at..]}";
    }
}
