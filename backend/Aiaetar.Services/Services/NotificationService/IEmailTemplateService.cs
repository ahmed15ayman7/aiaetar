using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.NotificationService.Dtos;

namespace Aiaetar.Services.Services.NotificationService;

// Editing the emails' wording from the settings (settings.manage).
public interface IEmailTemplateService
{
    Task<ServiceResult<IReadOnlyList<EmailTemplateProfileDto>>> GetAllAsync();
    Task<ServiceResult<EmailTemplateDetailsDto>> GetAsync(string key);

    // Refused if the text uses a variable the template doesn't have.
    Task<ServiceResult<EmailTemplateDetailsDto>> UpdateAsync(Guid callerId, string key, UpdateEmailTemplateDto dto);

    // Back to the catalogue's wording.
    Task<ServiceResult<EmailTemplateDetailsDto>> ResetAsync(Guid callerId, string key);

    // The saved wording, or an unsaved draft, rendered with sample values.
    Task<ServiceResult<EmailPreviewDto>> PreviewAsync(string key, UpdateEmailTemplateDto? draft);
}
