using System.Text;

using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Security;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.AuthService;
using Aiaetar.Services.Services.TokenService;
using Aiaetar.Services.Settings;
using Aiaetar.Services.Validators;
using Aiaetar.WebAPI.Authorization;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Extensions;

public static class IdentityServiceExtension
{
    public static IServiceCollection AddIdentityService(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<JwtSettings>()
            .Bind(configuration.GetSection(JwtSettings.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services.AddOptions<SessionSettings>()
            .Bind(configuration.GetSection(SessionSettings.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services
            .AddIdentityCore<User>(options =>
            {
                // Lockout stated explicitly, not left to framework defaults (CLAUDE.md "Security").
                options.Lockout.MaxFailedAccessAttempts = 5;
                options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
                options.Lockout.AllowedForNewUsers = true;

                options.User.RequireUniqueEmail = true;

                // Version 3 adds the passkeys table (sign-in with a passkey).
                options.Stores.SchemaVersion = IdentitySchemaVersions.Version3;

                options.Password.RequiredLength = PasswordRules.MinimumLength;
                options.Password.RequireDigit = true;
                options.Password.RequireLowercase = true;
                options.Password.RequireUppercase = true;
                options.Password.RequireNonAlphanumeric = false;
                options.Password.RequiredUniqueChars = 4;
            })
            .AddRoles<Role>()
            .AddUserStore<HashedRecoveryCodeUserStore>()
            .AddRoleStore<LiveRoleStore>()
            .AddDefaultTokenProviders()
            .AddTokenProvider<SingleUseAuthenticatorTokenProvider>(TokenOptions.DefaultAuthenticatorProvider);

        // Passkeys are created on the admin's pages, so the admin's host is the relying party and its origin the only
        // one accepted. Passkeys:ServerDomain and Passkeys:Origins override it (the e2e run signs in on localhost:
        // a passkey can't belong to an IP address).
        services.AddHttpContextAccessor();
        services.AddScoped<IPasskeyHandler<User>, PasskeyHandler<User>>();
        services.AddScoped<Aiaetar.Services.Services.PasskeyService.IPasskeyCeremony, Aiaetar.WebAPI.Authentication.PasskeyCeremony>();
        services.AddOptions<IdentityPasskeyOptions>().Configure<IOptions<UrlSettings>>((options, urls) =>
        {
            var admin = new Uri(urls.Value.Admin);
            var origins = configuration.GetSection("Passkeys:Origins").Get<string[]>() is { Length: > 0 } configured
                ? configured
                : [admin.GetLeftPart(UriPartial.Authority)];
            options.ServerDomain = configuration["Passkeys:ServerDomain"] is { Length: > 0 } domain ? domain : admin.Host;
            options.UserVerificationRequirement = "required";
            options.ResidentKeyRequirement = "required";
            options.ValidateOrigin = context => ValueTask.FromResult(!context.CrossOrigin && origins.Contains(context.Origin, StringComparer.OrdinalIgnoreCase));
        });

        // Invitation and password-reset links (single use; the security stamp changes once used). 48 hours, not the
        // framework's one: an admin invited on a Friday evening still activates over the weekend.
        services.Configure<DataProtectionTokenProviderOptions>(options => options.TokenLifespan = TimeSpan.FromHours(48));

        services
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer()
            // The partner scheme: a bearer key instead of a token. Separate on purpose, so a key can never stand in
            // for a staff session and a staff token can never reach a partner endpoint.
            .AddScheme<Microsoft.AspNetCore.Authentication.AuthenticationSchemeOptions, Aiaetar.WebAPI.Authentication.ApiKeyAuthenticationHandler>(Aiaetar.Services.Services.IntegrationService.ApiKeyFormat.Scheme, null);

        services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
            .Configure<IOptions<JwtSettings>>((options, jwtOptions) =>
            {
                var jwt = jwtOptions.Value;
                options.MapInboundClaims = false;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = jwt.Issuer,
                    ValidateAudience = true,
                    ValidAudience = jwt.Audience,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.FromSeconds(30),
                    NameClaimType = "name",
                };
                options.Events = new JwtBearerEvents
                {
                    // A signed-out or revoked session stops on its next request, not when its 15-minute token expires.
                    OnTokenValidated = async context =>
                    {
                        var principal = context.Principal!;
                        if (principal.GetUserIdOrNull() is not { } userId
                            || !Guid.TryParse(principal.FindFirst(TokenService.SessionClaim)?.Value, out var sessionId)
                            || !await context.HttpContext.RequestServices.GetRequiredService<IAuthService>().IsSessionLiveAsync(userId, sessionId))
                            context.Fail("The session has ended.");
                    },
                };
            });

        // One policy per permission, named by its code: [Authorize(Policy = Permissions.UsersManage)].
        var authorization = services.AddAuthorizationBuilder();
        foreach (var permission in Permissions.All)
            authorization.AddPolicy(permission.Code, policy => policy
                .RequireAuthenticatedUser()
                .AddRequirements(new PermissionRequirement(permission.Code)));

        foreach (var (name, roles) in Aiaetar.Services.Authorization.PortalPolicies.Roles)
            authorization.AddPolicy(name, policy => policy.RequireAuthenticatedUser().AddRequirements(new AccountKindRequirement(roles)));

        // One policy per partner scope: [Authorize(AuthenticationSchemes = ApiKeyFormat.Scheme, Policy = ApiScopes.Policy(...))].
        foreach (var scope in Aiaetar.Services.Authorization.ApiScopes.All)
            authorization.AddPolicy(Aiaetar.Services.Authorization.ApiScopes.Policy(scope.Code), policy => policy
                .RequireAuthenticatedUser()
                .RequireClaim(Aiaetar.WebAPI.Authentication.ApiKeyAuthenticationHandler.ScopeClaim, scope.Code));

        services.AddScoped<IAuthorizationHandler, PermissionAuthorizationHandler>();
        services.AddScoped<IAuthorizationHandler, AccountKindHandler>();
        services.AddSingleton<Microsoft.AspNetCore.Authorization.IAuthorizationMiddlewareResultHandler, ServiceResultAuthorizationResultHandler>();

        return services;
    }
}
