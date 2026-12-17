using Microsoft.AspNetCore.Identity;

using Aiaetar.Data.Entities;
using Aiaetar.Services.Services.PasskeyService;

namespace Aiaetar.WebAPI.Authentication;

// Identity's own WebAuthn handler, given the request it needs. Which origins and domain count is set once in
// IdentityServiceExtension (the admin's), never taken from the request: the API is reached through the BFF.
public class PasskeyCeremony(IPasskeyHandler<User> handler, IHttpContextAccessor accessor) : IPasskeyCeremony
{
    private HttpContext Http => accessor.HttpContext ?? throw new InvalidOperationException("A passkey ceremony runs inside a request.");

    public async Task<(string OptionsJson, string State)> BeginRegistrationAsync(User user)
    {
        var entity = new PasskeyUserEntity { Id = user.Id.ToString(), Name = user.Email ?? user.Id.ToString(), DisplayName = user.FullName };
        var result = await handler.MakeCreationOptionsAsync(entity, Http);
        return (result.CreationOptionsJson, result.AttestationState ?? string.Empty);
    }

    public async Task<(UserPasskeyInfo? Passkey, string? Error)> FinishRegistrationAsync(string credentialJson, string state)
    {
        var result = await handler.PerformAttestationAsync(new PasskeyAttestationContext { CredentialJson = credentialJson, AttestationState = state, HttpContext = Http });
        return result.Succeeded ? (result.Passkey, null) : (null, result.Failure?.Message);
    }

    public async Task<(string OptionsJson, string State)> BeginSignInAsync()
    {
        var result = await handler.MakeRequestOptionsAsync(null, Http);
        return (result.RequestOptionsJson, result.AssertionState ?? string.Empty);
    }

    public async Task<(User? User, UserPasskeyInfo? Passkey, string? Error)> FinishSignInAsync(string credentialJson, string state)
    {
        var result = await handler.PerformAssertionAsync(new PasskeyAssertionContext { CredentialJson = credentialJson, AssertionState = state, HttpContext = Http });
        return result.Succeeded ? (result.User, result.Passkey, null) : (null, null, result.Failure?.Message);
    }
}
