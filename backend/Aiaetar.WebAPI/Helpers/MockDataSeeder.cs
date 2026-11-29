using Bogus;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Data.Security;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.PeopleService.Rules;
using Aiaetar.Services.Authorization;

using Person = Aiaetar.Data.Entities.Person;

namespace Aiaetar.WebAPI.Helpers;

// Development-only sample data (CLAUDE.md "Development Data Seeding"). Called only from DatabaseInitializer
// when the environment is Development, after migrations and IdentitySeeder. Every method is idempotent.
public static class MockDataSeeder
{
    // Every sample account signs in with this. It exists only in local development databases.
    public const string DevPassword = "Aiaetar-Dev-2026";

    // Fixed authenticator key for the sample 2FA account, so a developer can add it to an authenticator app.
    public const string DevAuthenticatorKey = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";

    public static async Task SeedAsync(AiaetarDbContext context, IFieldEncryptor encryptor)
    {
        await SeedUsersAsync(context);
        await SeedPeopleAsync(context, encryptor);
    }

    // Name pairs as staff would type them: Arabic, and its usual English spelling.
    private static readonly (string Ar, string En)[] FirstNames =
    [
        ("محمد", "Mohamed"), ("أحمد", "Ahmed"), ("محمود", "Mahmoud"), ("مصطفى", "Mostafa"), ("علي", "Ali"),
        ("حسن", "Hassan"), ("عمر", "Omar"), ("خالد", "Khaled"), ("يوسف", "Youssef"), ("كريم", "Karim"),
        ("طارق", "Tarek"), ("هشام", "Hesham"), ("سامح", "Sameh"), ("وليد", "Walid"), ("مينا", "Mina"),
    ];

    private static readonly (string Ar, string En)[] WomenNames =
    [
        ("فاطمة", "Fatma"), ("مريم", "Mariam"), ("نورا", "Noura"), ("سارة", "Sara"), ("هبة", "Heba"),
        ("منى", "Mona"), ("ياسمين", "Yasmine"), ("دينا", "Dina"), ("رانيا", "Rania"), ("أسماء", "Asmaa"),
    ];

    private static readonly (string Ar, string En)[] FamilyNames =
    [
        ("السيد", "El-Sayed"), ("إبراهيم", "Ibrahim"), ("عبد الرحمن", "Abdelrahman"), ("فرحات", "Farhat"),
        ("كامل", "Kamel"), ("سعيد", "Said"), ("جمال", "Gamal"), ("صلاح", "Salah"), ("نبيل", "Nabil"), ("فتحي", "Fathy"),
    ];

    public static async Task SeedPeopleAsync(AiaetarDbContext context, IFieldEncryptor encryptor)
    {
        if (await context.People.AnyAsync())
            return;

        var random = new Random(2026); // fixed seed: the same sample people on every machine
        var people = new List<Person>();
        for (var i = 0; i < 60; i++)
        {
            var female = i % 3 == 0;
            var first = female ? WomenNames[random.Next(WomenNames.Length)] : FirstNames[random.Next(FirstNames.Length)];
            var father = FirstNames[random.Next(FirstNames.Length)];
            var family = FamilyNames[random.Next(FamilyNames.Length)];
            var role = i % 10 == 0 ? PersonRoleType.Trainer : i % 15 == 1 ? PersonRoleType.Staff : PersonRoleType.Trainee;
            people.Add(NewPerson(encryptor,
                $"{first.En} {father.En} {family.En}", $"{first.Ar} {father.Ar} {family.Ar}",
                IdDocumentType.NationalId, NationalId(random, female), "EG",
                $"+2010{random.Next(10_000_000, 99_999_999)}", $"{first.En.ToLowerInvariant()}.{family.En.ToLowerInvariant().Replace("-", "")}{i}@example.com",
                role, trainerSpecialty: role == PersonRoleType.Trainer ? ("Hotel Operations", "تشغيل الفنادق") : null));
        }

        // Edge cases: a passport holder, someone who is both trainer and trainee, a staff member with missing
        // contact details ("بيانات ناقصة"), maximum-length names, and a soft-deleted record.
        people.Add(NewPerson(encryptor, "Faisal Abdullah Al-Qahtani", "فيصل عبدالله القحطاني", IdDocumentType.Passport, "A12345678", "SA",
            "+966501234567", "faisal.alqahtani@example.com", PersonRoleType.Trainee));
        var dual = NewPerson(encryptor, "Heba Mostafa Kamel", "هبة مصطفى كامل", IdDocumentType.NationalId, "28503150101234", "EG",
            "+201001112233", "heba.kamel@example.com", PersonRoleType.Trainer, trainerSpecialty: ("Quality Management", "إدارة الجودة"));
        dual.Roles.Add(new PersonRole { Role = PersonRoleType.Trainee });
        people.Add(dual);
        people.Add(NewPerson(encryptor, "Staff Without Contact", null, IdDocumentType.NationalId, "29107011401235", "EG",
            null, null, PersonRoleType.Staff));
        people.Add(NewPerson(encryptor, new string('A', 200), new string('ب', 200), IdDocumentType.NationalId, "30001010101016", "EG",
            "+201009998877", "long.name@example.com", PersonRoleType.Trainee));
        var deleted = NewPerson(encryptor, "Removed Duplicate Entry", "سجل مكرر محذوف", IdDocumentType.NationalId, "29912312101017", "EG",
            "+201005554433", "removed@example.com", PersonRoleType.Trainee);
        deleted.DeletedAt = DateTime.UtcNow.AddDays(-10);
        people.Add(deleted);

        context.People.AddRange(people);
        await context.SaveChangesAsync();
    }

    private static Person NewPerson(IFieldEncryptor encryptor, string name, string? nameAr, IdDocumentType type, string idNumber,
        string nationality, string? phone, string? email, PersonRoleType role, (string En, string Ar)? trainerSpecialty = null)
    {
        EgyptianNationalId.TryParse(idNumber, out var birthDate, out var gender);
        var person = new Person
        {
            FullName = name,
            FullNameAr = nameAr,
            IdDocumentType = type,
            IdNumber = idNumber,
            IdNumberHash = encryptor.Hash(PersonalDataRules.IdHashInput(type, idNumber)),
            Nationality = nationality,
            BirthDate = type == IdDocumentType.NationalId ? birthDate : new DateOnly(1990, 6, 15),
            Gender = type == IdDocumentType.NationalId ? gender : Gender.Male,
            Phone = phone,
            PhoneHash = phone is null ? null : encryptor.Hash(PersonalDataRules.PhoneHashInput(phone)),
            Email = email,
            SearchText = string.Join(' ', new[] { name, nameAr, email }.Select(SearchNormalizer.Normalize).Where(t => t.Length > 0)),
        };
        person.Roles.Add(new PersonRole
        {
            Role = role,
            Specialty = trainerSpecialty?.En,
            SpecialtyAr = trainerSpecialty?.Ar,
            Bio = trainerSpecialty is null ? null : "Fifteen years in hotel and hospitality training.",
            BioAr = trainerSpecialty is null ? null : "خبرة خمسة عشر عاماً في تدريب الفنادق والضيافة.",
        });
        return person;
    }

    // A valid-shaped Egyptian national ID: century, birth date, governorate, sequence (odd = male), check digit.
    private static string NationalId(Random random, bool female)
    {
        var birth = new DateOnly(1975, 1, 1).AddDays(random.Next(0, 365 * 30));
        var century = birth.Year >= 2000 ? '3' : '2';
        string[] governorates = ["01", "02", "12", "13", "21", "88"];
        var genderDigit = random.Next(0, 5) * 2 + (female ? 0 : 1);
        return $"{century}{birth:yyMMdd}{governorates[random.Next(governorates.Length)]}{random.Next(100, 999)}{genderDigit}{random.Next(0, 9)}";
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
