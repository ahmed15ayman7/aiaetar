namespace Aiaetar.Data.Enums;

// How strongly a session was authenticated. Carried on the session and into the access token's "amr" claim.
public enum AuthenticationLevel
{
    Password,
    MultiFactor,
}
