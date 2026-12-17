using Microsoft.AspNetCore.Identity;

using Aiaetar.Data.Entities;

namespace Aiaetar.Services.Services.PasskeyService;

// The WebAuthn ceremony itself (Identity's passkey handler), which needs the HTTP request, so it is implemented in
// the WebAPI. Options go to the browser as JSON; the state stays on the server until the browser answers.
public interface IPasskeyCeremony
{
    Task<(string OptionsJson, string State)> BeginRegistrationAsync(User user);
    Task<(UserPasskeyInfo? Passkey, string? Error)> FinishRegistrationAsync(string credentialJson, string state);
    Task<(string OptionsJson, string State)> BeginSignInAsync();
    Task<(User? User, UserPasskeyInfo? Passkey, string? Error)> FinishSignInAsync(string credentialJson, string state);
}
