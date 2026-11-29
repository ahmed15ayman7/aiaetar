using Microsoft.AspNetCore.Identity;

using Aiaetar.Data.Entities;
using Aiaetar.Services.Authorization;

namespace Aiaetar.WebAPI.Helpers;

// Real, production-needed data, so it runs in every environment (unlike MockDataSeeder):
// the role templates, and the first CEO account when none exists yet.
public static class IdentitySeeder
{
    public static async Task SeedAsync(IServiceProvider services, IConfiguration configuration, ILogger logger)
    {
        var roleManager = services.GetRequiredService<RoleManager<Role>>();
        foreach (var template in RoleTemplates.All)
        {
            var role = await roleManager.FindByNameAsync(template.Name);
            if (role is null)
            {
                await EnsureAsync(roleManager.CreateAsync(new Role
                {
                    Name = template.Name,
                    DisplayName = template.DisplayName,
                    DisplayNameAr = template.DisplayNameAr,
                }), $"create role {template.Name}");
                logger.LogInformation("Created role {Role}", template.Name);
            }
            else if (role.DisplayName != template.DisplayName || role.DisplayNameAr != template.DisplayNameAr)
            {
                role.DisplayName = template.DisplayName;
                role.DisplayNameAr = template.DisplayNameAr;
                await EnsureAsync(roleManager.UpdateAsync(role), $"update role {template.Name}");
            }
        }

        var userManager = services.GetRequiredService<UserManager<User>>();
        if ((await userManager.GetUsersInRoleAsync(RoleTemplates.Ceo)).Count > 0)
            return;

        // Secrets: Seed__AdminEmail / Seed__AdminPassword as environment variables, or user-secrets locally.
        var email = configuration["Seed:AdminEmail"];
        var password = configuration["Seed:AdminPassword"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            logger.LogWarning("No CEO account exists and Seed:AdminEmail / Seed:AdminPassword are not set; skipping the first-admin seed");
            return;
        }

        var admin = new User
        {
            UserName = email,
            Email = email,
            EmailConfirmed = true,
            FullName = configuration["Seed:AdminName"] ?? "Chief Executive Officer",
            FullNameAr = configuration["Seed:AdminNameAr"],
        };
        await EnsureAsync(userManager.CreateAsync(admin, password), "create first CEO");
        await EnsureAsync(userManager.AddToRoleAsync(admin, RoleTemplates.Ceo), "assign CEO role");
        logger.LogInformation("Created the first CEO account {UserId}", admin.Id);
    }

    private static async Task EnsureAsync(Task<IdentityResult> operation, string step)
    {
        var result = await operation;
        if (!result.Succeeded)
            throw new InvalidOperationException($"Identity seed step '{step}' failed: {string.Join(", ", result.Errors.Select(e => e.Code))}");
    }
}
