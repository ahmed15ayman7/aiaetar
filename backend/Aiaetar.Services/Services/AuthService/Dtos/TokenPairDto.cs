namespace Aiaetar.Services.Services.AuthService.Dtos;

public class TokenPairDto
{
    public required string AccessToken { get; set; }
    public DateTime AccessTokenExpiresAt { get; set; }

    // The BFF keeps this in an HttpOnly + Secure cookie; it never reaches browser JavaScript.
    public required string RefreshToken { get; set; }
    public DateTime RefreshTokenExpiresAt { get; set; }
    public Guid SessionId { get; set; }
}
