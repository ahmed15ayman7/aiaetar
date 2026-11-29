using Bogus;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Authorization;

namespace Aiaetar.WebAPI.Helpers;

// Development-only sample data (CLAUDE.md "Development Data Seeding"). Called only from DatabaseInitializer
// when the environment is Development, after migrations and IdentitySeeder. Every method is idempotent.
public static class MockDataSeeder
{
    // Every sample account signs in with this. It exists only in local development databases.
    public const string DevPassword = "Aiaetar-Dev-2026";

    // Fixed authenticator key for the sample 2FA account, so a developer can add it to an authenticator app.
    public const string DevAuthenticatorKey = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";

    public static async Task SeedAsync(AiaetarDbContext context)
    {
        await SeedUsersAsync(context);
    }

    public static async Task SeedUsersAsync(AiaetarDbContext context)
    {
        if (await context.Users.AnyAsync(u => u.Email!.EndsWith("@dev.aiaetar.local")))
            return;

        var roles = await context.Roles.ToDictionaryAsync(r => r.Name!, r => r.Id);
        var hasher = new PasswordHasher<User>();
        var users = new List<(User User, string Role)>
        {
            // One account per role template, named as in the prototype.
            (Make("ceo@dev.aiaetar.local", "Dr. Farhat", "د. فرحات", PreferredLanguage.Ar), RoleTemplates.Ceo),
            (Make("education@dev.aiaetar.local", "Head of Education", "مدير قطاع التعليم", PreferredLanguage.Ar), RoleTemplates.EducationManager),
            (Make("certificates@dev.aiaetar.local", "Certificates Officer", "مسؤول الشهادات", PreferredLanguage.Ar), RoleTemplates.CertificatesOfficer),
            (Make("quality@dev.aiaetar.local", "Quality Manager", "مدير الجودة", PreferredLanguage.En), RoleTemplates.QualityManager),
            (Make("it@dev.aiaetar.local", "Eng. Khaled", "م. خالد", PreferredLanguage.Ar), RoleTemplates.ItAdmin),
            (Make("chief-editor@dev.aiaetar.local", "Dr. Heba", "د. هبة", PreferredLanguage.Ar), RoleTemplates.EditorChief),
            (Make("editor@dev.aiaetar.local", "Mr. Youssef", "أ. يوسف", PreferredLanguage.Ar), RoleTemplates.Editor),

            // Edge cases: deactivated, locked out, no Arabic name, a maximum-length name.
            (Make("deactivated@dev.aiaetar.local", "Former Staff Member", "موظف سابق", PreferredLanguage.Ar, isActive: false), RoleTemplates.EducationManager),
            (Make("locked@dev.aiaetar.local", "Locked Out User", "مستخدم مقفول", PreferredLanguage.Ar, lockedOut: true), RoleTemplates.Editor),
            (Make("english-only@dev.aiaetar.local", "English Name Only", null, PreferredLanguage.En), RoleTemplates.Editor),
            (Make("long-name@dev.aiaetar.local", new string('L', 200), new string('ل', 200), PreferredLanguage.Ar), RoleTemplates.Editor),
        };

        // Enough extra accounts to page through the users list (page size 10).
        var faker = new Faker("en");
        for (var i = 0; i < 18; i++)
        {
            var name = faker.Name.FullName();
            users.Add((Make($"staff{i + 1:00}@dev.aiaetar.local", name, null, i % 2 == 0 ? PreferredLanguage.Ar : PreferredLanguage.En),
                i % 3 == 0 ? RoleTemplates.EducationManager : RoleTemplates.Editor));
        }

        foreach (var (user, role) in users)
        {
            user.PasswordHash = hasher.HashPassword(user, DevPassword);
            context.Users.Add(user);
            context.UserRoles.Add(new UserRole { UserId = user.Id, RoleId = roles[role] });
        }

        // The CEO has 2FA on, with a known key; the certificates officer holds a per-user grant and a denial.
        var ceo = users[0].User;
        ceo.TwoFactorEnabled = true;
        context.UserTokens.Add(new IdentityUserToken<Guid>
        {
            UserId = ceo.Id,
            LoginProvider = "[AspNetUserStore]",
            Name = "AuthenticatorKey",
            Value = DevAuthenticatorKey,
        });

        var officer = users[2].User;
        context.UserPermissions.AddRange(
            new UserPermission { UserId = officer.Id, Permission = Permissions.ReportsExport, IsGranted = true, ChangedById = ceo.Id },
            new UserPermission { UserId = officer.Id, Permission = Permissions.PeopleViewSensitive, IsGranted = false, ChangedById = ceo.Id });

        await context.SaveChangesAsync();
    }

    private static User Make(string email, string name, string? nameAr, PreferredLanguage language, bool isActive = true, bool lockedOut = false) => new()
    {
        UserName = email,
        NormalizedUserName = email.ToUpperInvariant(),
        Email = email,
        NormalizedEmail = email.ToUpperInvariant(),
        EmailConfirmed = true,
        FullName = name,
        FullNameAr = nameAr,
        PreferredLanguage = language,
        IsActive = isActive,
        LockoutEnabled = true,
        LockoutEnd = lockedOut ? DateTimeOffset.UtcNow.AddYears(1) : null,
        AccessFailedCount = lockedOut ? 5 : 0,
        LastLoginAt = isActive ? DateTime.UtcNow.AddDays(-2) : null,
    };
}
