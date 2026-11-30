using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.NotificationService.Dtos;

namespace Aiaetar.Services.Services.NotificationService;

// The unsubscribe link in trainee emails (public; the signed token is the credential).
public interface IEmailPreferenceService
{
    Task<ServiceResult<EmailSubscriptionDto>> GetAsync(string token);
    Task<ServiceResult<EmailSubscriptionDto>> UnsubscribeAsync(string token);
}
