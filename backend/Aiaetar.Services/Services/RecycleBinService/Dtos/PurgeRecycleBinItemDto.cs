namespace Aiaetar.Services.Services.RecycleBinService.Dtos;

public class PurgeRecycleBinItemDto
{
    // The CEO's current authenticator code: deleting for good can't be undone.
    public string TwoFactorCode { get; set; } = string.Empty;
}
