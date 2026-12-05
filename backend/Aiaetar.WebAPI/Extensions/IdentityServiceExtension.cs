using System.Text;

using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

using Aiaetar.Data.Contexts;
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

                options.Password.RequiredLength = PasswordRules.MinimumLength;
                options.Password.RequireDigit = true;
                options.Password.RequireLowercase = true;
                options.Password.RequireUppercase = true;
                options.Password.RequireNonAlphanumeric = false;
                options.Password.RequiredUniqueChars = 4;
            })
            .AddRoles<Role>()
            .AddEntityFrameworkStores<AiaetarDbContext>()
            .AddUserStore<HashedRecoveryCodeUserStore>()
            .AddDefaultTokenProviders()
            .AddTokenProvider<SingleUseAuthenticatorTokenProvider>(TokenOptions.DefaultAuthenticatorProvider);

        // Invitation and password-reset links (scope: valid one hour, single use; the security stamp changes once used).
        services.Configure<DataProtectionTokenProviderOptions>(options => options.TokenLifespan = TimeSpan.FromHours(1));

        services
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer();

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
                    // Browsers can't set headers on a WebSocket, so SignalR sends the token in the query string.
                    OnMessageReceived = context =>
                    {
                        if (context.HttpContext.Request.Path.StartsWithSegments("/hubs")
                            && context.Request.Query["access_token"].ToString() is { Length: > 0 } token)
                            context.Token = token;
                        return Task.CompletedTask;
                    },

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

        services.AddScoped<IAuthorizationHandler, PermissionAuthorizationHandler>();
        services.AddSingleton<Microsoft.AspNetCore.Authorization.IAuthorizationMiddlewareResultHandler, ServiceResultAuthorizationResultHandler>();

        return services;
    }
}
