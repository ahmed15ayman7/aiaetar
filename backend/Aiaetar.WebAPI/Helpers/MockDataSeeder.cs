using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using Bogus;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Data.Security;
using Aiaetar.Services.Services.AssessmentService;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.BulkIssueService;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.NotificationService;
using Aiaetar.Services.Services.PeopleService.Rules;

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

    public static async Task SeedAsync(AiaetarDbContext context, IFieldEncryptor encryptor, IFileStorage storage)
    {
        await SeedUsersAsync(context);
        await SeedPeopleAsync(context, encryptor);
        await SeedFacilitiesAsync(context);
        await SeedProgramsAsync(context);
        await SeedCertificatesAsync(context);
        await SeedFilesAsync(context, storage);
        await SeedBulkIssuesAsync(context, storage);
        await SeedAssessmentsAsync(context);
        await SeedDocumentsAsync(context);
        await SeedMagazineAsync(context);
        await SeedExpensesAsync(context);
        await SeedTrainersAsync(context);
        await SeedTeamAsync(context);
        await SeedVerificationAsync(context, storage);
        await SeedEmailsAsync(context);
        await SeedInAppNotificationsAsync(context);
        await SeedAuditAsync(context);
        await SeedUnansweredQuestionsAsync(context);
        await SeedRegistrationsAsync(context);
        await SeedPortalAsync(context);
    }

    // Two registration pages: an open one with every question type and a request in each status, and a closed one.
    public static async Task SeedRegistrationsAsync(AiaetarDbContext context)
    {
        if (await context.RegistrationPages.AnyAsync())
            return;

        var now = DateTime.UtcNow;
        var programs = await context.Programs.Where(p => p.Category == ProgramCategory.Diploma).OrderBy(p => p.Code).Take(2).ToListAsync();
        var open = new RegistrationPage
        {
            Program = programs[0], Slug = "hotel", IsOpen = true, CreatedAt = now, UpdatedAt = now,
            ReceivesAr = "شهادة دبلوم مهني من المعهد\nمشروع تخرج تطبيقي", Receives = "A professional diploma certificate\nAn applied graduation project",
            Questions =
            [
                new() { LabelAr = "المؤهل الدراسي", Label = "Qualification", Type = RegistrationQuestionType.Choice, Required = true, Options = ["بكالوريوس", "دبلوم فني", "ثانوية عامة"] },
                new() { LabelAr = "سنين الخبرة", Label = "Years of experience", Type = RegistrationQuestionType.Number, Required = true },
                new() { LabelAr = "تاريخ البدء المناسب", Type = RegistrationQuestionType.Date },
                new() { LabelAr = "ملاحظات", Label = "Notes", Type = RegistrationQuestionType.LongText },
            ],
        };
        context.RegistrationPages.AddRange(open,
            new RegistrationPage { Program = programs[1], Slug = "closed-diploma", IsOpen = false, CreatedAt = now.AddDays(-30), UpdatedAt = now });

        Registration Request(string name, RegistrationStatus status, int daysAgo, params string[] answers) => new()
        {
            Page = open, Name = name, Email = $"applicant{daysAgo}@example.com", Phone = $"+2010000000{daysAgo:00}", Status = status,
            CreatedAt = now.AddDays(-daysAgo), UpdatedAt = now,
            Answers = open.Questions.Select((q, i) => new RegistrationAnswer { QuestionId = q.Id, Question = q.LabelAr, Value = answers.ElementAtOrDefault(i) ?? "" }).ToList(),
        };
        context.Registrations.AddRange(
            Request("نور سمير", RegistrationStatus.New, 1, "بكالوريوس", "3"),
            Request("ياسين محمود", RegistrationStatus.Contacted, 2, "دبلوم فني", "7", "2027-02-01"),
            Request("Salma Adel", RegistrationStatus.Accepted, 3, "بكالوريوس", "0", "", new string('س', 1500)),
            Request("كريم فؤاد", RegistrationStatus.Declined, 4, "ثانوية عامة", "12"));
        await context.SaveChangesAsync();
    }

    // What the assistant could not answer: a much-asked question, one asked once, one already masked, one at the cap.
    // A facility portal with all four roles and something on every page (Red Sea), a second facility to prove the two
    // never see each other (Nile), and a third whose portal is empty (Oasis). Every account uses DevPassword.
    public static async Task SeedPortalAsync(AiaetarDbContext context)
    {
        if (await context.FacilityDepartments.AnyAsync())
            return;

        var now = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);
        var hasher = new PasswordHasher<User>();
        var redSea = await context.Facilities.FirstAsync(f => f.Name.StartsWith("Red Sea"));
        var nile = await context.Facilities.FirstAsync(f => f.Name.StartsWith("Nile"));
        var oasis = await context.Facilities.FirstAsync(f => f.Name.StartsWith("Oasis"));
        var qualityId = await context.Users.Where(u => u.Email == "quality@dev.aiaetar.local").Select(u => u.Id).FirstAsync();

        var holding = new Holding { Name = "Sample Coast Holding", NameAr = "الساحل القابضة (عينة)", CreatedAt = now, UpdatedAt = now };
        context.Holdings.Add(holding);
        redSea.HoldingId = holding.Id;
        redSea.ContractNumber = $"AG-{today.Year}-014";
        redSea.ContractStartsOn = today.AddDays(-200);
        redSea.ContractEndsOn = today.AddDays(165);

        FacilityDepartment Department(Facility facility, string name, string? nameAr) => new() { FacilityId = facility.Id, Name = name, NameAr = nameAr, CreatedAt = now, UpdatedAt = now };
        var safety = Department(redSea, "Safety and maintenance", "السلامة والصيانة");
        var housekeeping = Department(redSea, "Housekeeping", "الإشراف الداخلي");
        var kitchen = Department(redSea, "Kitchen", "المطبخ");
        // No Arabic name, and nobody in it.
        var residents = Department(redSea, "Resident services", null);
        var nileKitchen = Department(nile, "Central kitchen", "المطبخ المركزي");
        context.FacilityDepartments.AddRange(safety, housekeeping, kitchen, residents, nileKitchen);
        await context.SaveChangesAsync();

        User Account(string email, string name, string? nameAr, Facility facility, FacilityRole role, string job, FacilityDepartment? department = null, bool active = true)
        {
            var user = Make($"{email}@dev.aiaetar.local", name, nameAr, PreferredLanguage.Ar, active);
            user.FacilityId = facility.Id;
            user.FacilityRole = role;
            user.DepartmentId = department?.Id;
            user.JobTitle = job;
            user.PasswordHash = hasher.HashPassword(user, DevPassword);
            return user;
        }

        var manager = Account("facility-gm", "Sample General Manager", "المدير العام (عينة)", redSea, FacilityRole.GeneralManager, "المدير العام");
        var quality = Account("facility-quality", "Sample Quality Manager", "مسؤول الجودة (عينة)", redSea, FacilityRole.QualityManager, "مدير الجودة");
        var head = Account("facility-head", "Sample Safety Head", "رئيس السلامة (عينة)", redSea, FacilityRole.DepartmentHead, "رئيس قسم السلامة", safety);
        var employee = Account("facility-employee", "Sample Employee", "موظف (عينة)", redSea, FacilityRole.Employee, "فني صيانة", safety);
        var invited = Account("facility-invited", "Sample Invited Head", null, redSea, FacilityRole.DepartmentHead, "رئيس الإشراف", housekeeping);
        invited.PasswordHash = null;
        invited.LastLoginAt = null;
        // This one opens the requests on top of what a department head does.
        invited.PortalSections = [.. PortalSections.Defaults[FacilityRole.DepartmentHead], PortalSections.Requests];
        context.Users.AddRange(manager, quality, head, employee, invited,
            Account("facility-stopped", "Sample Former Head", "رئيس سابق (عينة)", redSea, FacilityRole.DepartmentHead, "رئيس المطبخ", kitchen, active: false),
            Account("nile-gm", "Sample Nile Manager", "مدير النيل (عينة)", nile, FacilityRole.GeneralManager, "المدير العام"),
            Account("oasis-gm", "Sample Oasis Manager", "مدير واحة (عينة)", oasis, FacilityRole.GeneralManager, "المدير العام"));

        // Findings: one waiting for its department, one overdue, one nobody took yet.
        QualityFinding Finding(int serial, FindingClass kind, string requirement, string evidence, int openedDaysAgo, int dueInDays, FacilityDepartment? department) => new()
        {
            FacilityId = redSea.Id,
            Number = $"NCR-{now.Year}-{serial:0000}",
            Class = kind,
            Requirement = requirement,
            Evidence = evidence,
            Responsible = "المشغّل",
            DueOn = today.AddDays(dueInDays),
            DepartmentId = department?.Id,
            DepartmentNote = department is null ? null : "راجع مع المقاول وارفع صورة بعد التركيب",
            CreatedById = qualityId,
            CreatedAt = now.AddDays(-openedDaysAgo),
            UpdatedAt = now.AddDays(-openedDaysAgo),
        };
        context.QualityFindings.AddRange(
            Finding(9001, FindingClass.Major, "إضاءة الطوارئ في سلالم الهروب", "كشافان لا يعملان في السلم الشرقي", 20, 6, safety),
            Finding(9002, FindingClass.Minor, "سجل فحص المصاعد الشهري", "لا يوجد سجل لآخر شهرين", 45, -4, safety),
            Finding(9003, FindingClass.Minor, "تخزين مواد التنظيف", "عبوات بدون بطاقات تعريف", 12, 18, null));
        foreach (var finding in await context.QualityFindings.Where(f => f.FacilityId == redSea.Id && f.Status != FindingStatus.Open).ToListAsync())
            finding.DepartmentId = finding.Status == FindingStatus.Closed ? safety.Id : residents.Id;

        // An earlier assessment, so readiness has something to be compared with.
        context.FacilityAssessments.Add(new FacilityAssessment
        {
            FacilityId = redSea.Id,
            Number = $"FAR-{now.Year - 1}-901",
            Type = AssessmentType.IntegratedInternalAudit,
            Stage = ProjectStage.InOperation,
            Status = AssessmentStatus.Approved,
            AuditDate = today.AddDays(-250),
            LeadAuditor = "Sample Lead Auditor",
            Standards = ["ISO9001"],
            CreatedById = qualityId,
            ApprovedAt = now.AddDays(-245),
            CreatedAt = now.AddDays(-250),
            UpdatedAt = now.AddDays(-245),
            Items = Enumerable.Range(1, 78).Select(position => new AssessmentItem
            {
                Position = position,
                Result = position % 9 == 0 ? ItemResult.Unmet : position % 5 == 0 ? ItemResult.Partial : ItemResult.Met,
            }).ToList(),
        });

        // A badge inside its renewal window: one condition renewed, the rest still to send.
        context.Badges.Add(new Badge
        {
            FacilityId = redSea.Id,
            Type = BadgeType.Iso45001,
            Scope = "Hurghada resort",
            ScopeAr = "منتجع الغردقة",
            Number = $"BDG-OHS-{now.Year}-09001",
            VerifyCode = "SAMPLEBDG1",
            Status = BadgeStatus.Issued,
            CurrentVersion = 1,
            IssuedAt = now.AddDays(-325),
            ExpiresAt = now.AddDays(40),
            CreatedById = qualityId,
            Conditions = Aiaetar.Services.Services.BadgeService.BadgeConditionCatalog.All.Select((c, i) => new BadgeCondition
            {
                Position = i + 1,
                Title = c.Title,
                TitleAr = c.TitleAr,
                CompletedAt = i == 0 ? now.AddDays(-2) : now.AddDays(-330),
                CompletedById = qualityId,
            }).ToList(),
        });

        // The seeded contract cohort is this facility's: it is still due. An older one is paid.
        var cohort = await context.Cohorts.Include(c => c.Enrollments).FirstAsync(c => c.Type == CohortType.Contract);
        cohort.FacilityId = redSea.Id;
        cohort.FacilityName = redSea.Name;
        cohort.FacilityNameAr = redSea.NameAr;
        FacilityDepartment?[] spread = [safety, housekeeping, kitchen, null];
        foreach (var (enrollment, i) in cohort.Enrollments.Select((e, i) => (e, i)))
        {
            enrollment.DepartmentId = spread[i % spread.Length]?.Id;
            enrollment.Status = i % 3 == 0 ? EnrollmentStatus.Completed : enrollment.Status;
        }
        if (cohort.Enrollments.FirstOrDefault() is { } own)
            (await context.People.FirstAsync(p => p.Id == own.PersonId)).Email = employee.Email;
        context.Cohorts.Add(new Cohort
        {
            ProgramId = cohort.ProgramId,
            Code = $"{cohort.Code}-P",
            Type = CohortType.Contract,
            Status = CohortStatus.Completed,
            StartDate = today.AddDays(-150),
            EndDate = today.AddDays(-148),
            Location = "Hurghada",
            LocationAr = "الغردقة",
            FacilityId = redSea.Id,
            FacilityName = redSea.Name,
            FacilityNameAr = redSea.NameAr,
            ContractAmount = 32000,
            ContractPaid = true,
            ContractPaymentRef = "SAMPLE-TRF-01",
            ContractPaymentConfirmedAt = now.AddDays(-140),
        });
        // Recorded before the portal: a typed name, no link.
        context.Cohorts.Add(new Cohort
        {
            ProgramId = cohort.ProgramId,
            Code = $"{cohort.Code}-U",
            Type = CohortType.Contract,
            Status = CohortStatus.Completed,
            StartDate = today.AddDays(-200),
            EndDate = today.AddDays(-198),
            FacilityName = "Nile Catering Co.",
            FacilityNameAr = "النيل للتموين",
            ContractAmount = 18000,
        });

        FacilityRequest Ask(int serial, Facility facility, User by, FacilityRequestKind kind, FacilityRequestStatus status, string title, string? details, string? reply, int daysAgo) => new()
        {
            FacilityId = facility.Id,
            Number = $"REQ-{now.Year}-{serial:0000}",
            Kind = kind,
            Status = status,
            Title = title,
            Details = details,
            Reply = reply,
            CreatedById = by.Id,
            CreatedAt = now.AddDays(-daysAgo),
            UpdatedAt = now.AddDays(-daysAgo),
        };
        context.FacilityRequests.AddRange(
            Ask(1, redSea, quality, FacilityRequestKind.Training, FacilityRequestStatus.InProgress, "دورة إسعافات أولية لموظفي الاستقبال", "١٥ موظفًا، ويفضّل أول الشهر القادم", "جارٍ تحديد المدرب", 9),
            Ask(2, redSea, manager, FacilityRequestKind.Question, FacilityRequestStatus.Done, "موعد زيارة التحقق", null, "الزيارة في موعدها المسجل في لوحة البداية.", 30),
            Ask(3, redSea, quality, FacilityRequestKind.BadgeRenewal, FacilityRequestStatus.Received, new string('ط', 200), null, null, 1),
            Ask(4, nile, manager, FacilityRequestKind.Complaint, FacilityRequestStatus.Received, "تأخر إصدار شهادة", null, null, 3));
        context.DocumentSerialCounters.Add(new DocumentSerialCounter { Kind = "REQ", Year = now.Year, LastValue = 4 });

        FacilityActivity Did(User by, string type, string subject, int hoursAgo) => new()
        {
            FacilityId = by.FacilityId!.Value,
            ActorName = by.FullName,
            ActorNameAr = by.FullNameAr,
            ActorRole = by.FacilityRole!.Value,
            Type = type,
            Subject = subject,
            At = now.AddHours(-hoursAgo),
        };
        context.FacilityActivities.AddRange(
            Did(quality, "finding.assigned", $"NCR-{now.Year}-9001 · Safety and maintenance", 30),
            Did(manager, "user.added", employee.FullName, 220),
            Did(quality, "request.sent", $"REQ-{now.Year}-0001", 216));

        context.UnansweredQuestions.Add(new UnansweredQuestion
        {
            FacilityId = redSea.Id,
            Question = "مين المسؤول عن فحص خزان السولار؟",
            Key = $"{redSea.Id:N}:مين المسؤول عن فحص خزان السولار",
            Count = 3,
            FirstAskedAt = now.AddDays(-6),
            LastAskedAt = now.AddDays(-1),
        });
        await context.SaveChangesAsync();
    }

    public static async Task SeedUnansweredQuestionsAsync(AiaetarDbContext context)
    {
        if (await context.UnansweredQuestions.AnyAsync(q => q.FacilityId == null))
            return;

        var now = DateTime.UtcNow;
        UnansweredQuestion Ask(string question, int count, int daysAgo) =>
            new() { Question = question, Key = question.ToLowerInvariant(), Count = count, FirstAskedAt = now.AddDays(-daysAgo - 3), LastAskedAt = now.AddDays(-daysAgo) };
        context.UnansweredQuestions.AddRange(
            Ask("فيه خصم للمجموعات؟", 14, 0),
            Ask("Do you offer evening classes?", 1, 2),
            Ask("شهادتي رقمها ••• مش ظاهرة", 3, 1),
            Ask(new string('س', 300), 1, 30));
        await context.SaveChangesAsync();
    }

    // Every seeded row above is already in the trail (AuditInterceptor records the seeding, as the system). This adds
    // the events nothing above produces: sign-ins (an unknown email, a wrong password, a lock-out) and a reveal.
    public static async Task SeedAuditAsync(AiaetarDbContext context)
    {
        if (await context.AuditEntries.AnyAsync(a => a.Action == "SignInFailed"))
            return;

        var ceo = await context.Users.FirstAsync(u => u.Email == "ceo@dev.aiaetar.local");
        var locked = await context.Users.FirstAsync(u => u.Email == "locked@dev.aiaetar.local");
        var person = await context.People.OrderBy(p => p.FullName).FirstAsync();
        var now = DateTime.UtcNow;
        AuditEntry Event(string action, string entity, Guid? entityId, Guid? actor, string ip, DateTime at, Dictionary<string, string?[]>? changes = null) =>
            new() { Action = action, Entity = entity, EntityId = entityId?.ToString(), ActorId = actor, IpAddress = ip, At = at, Changes = changes ?? [] };

        context.AuditEntries.AddRange(
            Event("SignedIn", nameof(User), ceo.Id, ceo.Id, "41.33.12.157", now.AddHours(-3), new() { ["level"] = [null, "MultiFactor"] }),
            Event("SignInFailed", nameof(User), null, null, "185.220.101.4", now.AddHours(-2), new() { ["reason"] = [null, "unknown email"], ["email"] = [null, "admin@aiaetar.com"] }),
            Event("SignInFailed", nameof(User), locked.Id, null, "41.33.12.160", now.AddHours(-1), new() { ["reason"] = [null, "wrong password"] }),
            Event("SignInFailed", nameof(User), locked.Id, null, "41.33.12.160", now.AddMinutes(-59), new() { ["reason"] = [null, "locked out"] }),
            Event("SensitiveDataRevealed", nameof(Person), person.Id, ceo.Id, "41.33.12.157", now.AddMinutes(-30)));
        await context.SaveChangesAsync();
    }

    // The bell with every state: unread and waiting, read and done, one that came back to its preparer, and one old
    // read row past its retention (the sweep removes it on the next cycle, which is the point of seeding it).
    public static async Task SeedInAppNotificationsAsync(AiaetarDbContext context)
    {
        if (await context.InAppNotifications.AnyAsync())
            return;

        var now = DateTime.UtcNow;
        var ceo = await context.Users.FirstAsync(u => u.Email == "ceo@dev.aiaetar.local");
        var officer = await context.Users.FirstAsync(u => u.Email == "certificates@dev.aiaetar.local");
        var it = await context.Users.FirstAsync(u => u.Email == "it@dev.aiaetar.local");

        InAppNotification Row(User user, string type, string payload, DateTime createdAt, DateTime? readAt = null, Guid? relatedId = null) => new()
        {
            UserId = user.Id,
            Type = type,
            PayloadJson = payload,
            DedupeKey = $"seed:{type}:{user.Id}:{createdAt.Ticks}",
            RelatedId = relatedId,
            CreatedAt = createdAt,
            ReadAt = readAt,
        };

        context.InAppNotifications.AddRange(
            Row(ceo, InAppNotificationTypes.CertificateSubmitted, """{"name":"Salma Nabil Ezzat","nameAr":"سلمى نبيل عزت","serial":"AIA-2026-00031","program":"Training of Trainers"}""", now.AddHours(-2)),
            Row(ceo, InAppNotificationTypes.ReceiptSubmitted, """{"name":"Tarek Hosny Amin","cohort":"TRN-2026-04","amount":"8500"}""", now.AddHours(-5)),
            Row(ceo, InAppNotificationTypes.VerificationReportReceived, """{"name":"Mostafa Adel","tried":"AIA-2025-00012","title":"Cairo University"}""", now.AddDays(-1), now.AddHours(-20)),
            Row(ceo, InAppNotificationTypes.CertificateSubmitted, """{"name":"Old holder"}""", now.AddDays(-120), now.AddDays(-118)),
            Row(officer, InAppNotificationTypes.CertificateReturned, """{"name":"Salma Nabil Ezzat","serial":"AIA-2026-00031","reason":"The program title does not match the cohort."}""", now.AddHours(-1)),
            Row(officer, InAppNotificationTypes.BulkIssueFinished, """{"count":"48","failed":"2"}""", now.AddDays(-2), now.AddDays(-2)),
            Row(it, InAppNotificationTypes.EmailGaveUp, """{"template":"CertificateReady","name":"Salma Nabil Ezzat"}""", now.AddHours(-3)));
        await context.SaveChangesAsync();
    }

    // The send log with every state: sent (with an attachment), waiting for a retry after a server error, given up,
    // and skipped for a trainee who unsubscribed (who is marked opted out). Bodies are empty: these were never real.
    public static async Task SeedEmailsAsync(AiaetarDbContext context)
    {
        if (await context.EmailMessages.AnyAsync())
            return;

        var now = DateTime.UtcNow;
        var people = await context.People.Where(p => p.DeletedAt == null && p.Email != null).OrderBy(p => p.FullName).Take(4).ToListAsync();
        var ceo = await context.Users.FirstAsync(u => u.Email == "ceo@dev.aiaetar.local");
        if (people.Count < 4)
            return;

        people[3].EmailOptOut = true;
        people[3].EmailOptOutAt = now.AddDays(-10);

        EmailMessage Message(string key, string subject, EmailStatus status, DateTime createdAt, Person? person = null, User? user = null) => new()
        {
            TemplateKey = key,
            ToAddress = person?.Email ?? user!.Email!,
            ToName = person?.FullName ?? user!.FullName,
            Subject = subject,
            Status = status,
            Priority = EmailPriority.Normal,
            Attempts = status == EmailStatus.Skipped ? 0 : 1,
            NextAttemptAt = createdAt,
            SentAt = status == EmailStatus.Sent ? createdAt.AddMinutes(1) : null,
            PersonId = person?.Id,
            UserId = user?.Id,
            CreatedAt = createdAt,
            UpdatedAt = createdAt,
        };

        var retrying = Message(EmailTemplateCatalog.PaymentConfirmed, "تم استلام دفعتك | Payment received", EmailStatus.Pending, now.AddMinutes(-20), people[1]);
        retrying.Attempts = 2;
        retrying.NextAttemptAt = now.AddMinutes(10);
        retrying.LastError = "Connection refused (mail.example.com:587)";
        retrying.HtmlBody = "<p>Sample message (development data).</p>"; // it will really go out, to the pickup folder
        retrying.TextBody = "Sample message (development data).";

        var failed = Message(EmailTemplateCatalog.CohortReminder, "تذكير | Reminder", EmailStatus.Failed, now.AddDays(-2), people[2]);
        failed.Attempts = 5;
        failed.LastError = "550 5.1.1 Mailbox does not exist";

        var skipped = Message(EmailTemplateCatalog.ExpiryReminder, "تذكير انتهاء الصلاحية | Expiry reminder", EmailStatus.Skipped, now.AddDays(-1), people[3]);
        skipped.LastError = "Recipient unsubscribed";

        context.EmailMessages.AddRange(
            Message(EmailTemplateCatalog.CertificateReady, "شهادتك من AIAETAR جاهزة | Your AIAETAR certificate is ready", EmailStatus.Sent, now.AddDays(-3), people[0]),
            Message(EmailTemplateCatalog.DailyDigest, "مستني اعتمادك | Waiting for you", EmailStatus.Sent, now.AddHours(-4), user: ceo),
            retrying, failed, skipped);
        await context.SaveChangesAsync();
    }

    // Two months of checks on the public page (every result, a guessed code, a right serial with the wrong name)
    // and two reports to the institute: a new one with an attached file, and a reviewed one.
    public static async Task SeedVerificationAsync(AiaetarDbContext context, IFileStorage storage)
    {
        if (await context.VerificationAttempts.AnyAsync())
            return;

        var certificates = await context.Certificates.Where(c => c.Serial != null).ToListAsync();
        var faker = new Faker { Random = new Randomizer(2026) };
        var now = DateTime.UtcNow;
        var attempts = new List<VerificationAttempt>();
        for (var i = 0; i < 120; i++)
        {
            var certificate = faker.PickRandom(certificates);
            var result = certificate.Status switch
            {
                CertificateStatus.Revoked => VerificationResult.Revoked,
                CertificateStatus.Suspended => VerificationResult.Suspended,
                _ when certificate.ExpiresAt is { } expires && expires < now => VerificationResult.Expired,
                _ => VerificationResult.Valid,
            };
            var method = faker.PickRandom(VerificationMethod.Code, VerificationMethod.Code, VerificationMethod.Code, VerificationMethod.Serial, VerificationMethod.Pdf);
            attempts.Add(new VerificationAttempt
            {
                Method = method,
                Result = result,
                CertificateId = certificate.Id,
                Query = method switch { VerificationMethod.Code => certificate.VerifyCode, VerificationMethod.Serial => certificate.Serial, _ => null },
                IpMasked = IpMasker.Mask(faker.Internet.Ip()),
                UserAgent = faker.Internet.UserAgent() is var agent && agent.Length > 200 ? agent[..200] : agent,
                At = now.AddMinutes(-faker.Random.Int(5, 60 * 24 * 60)),
            });
        }

        // Edge cases: a guessed code, a real serial with the wrong first name, an older version uploaded.
        attempts.Add(new VerificationAttempt { Method = VerificationMethod.Code, Result = VerificationResult.NotFound, Query = "ZZZZZZZZZZ", IpMasked = "41.33.12.0", At = now.AddHours(-2) });
        attempts.Add(new VerificationAttempt { Method = VerificationMethod.Serial, Result = VerificationResult.NotFound, Query = certificates[0].Serial, CertificateId = certificates[0].Id, NameMismatch = true, IpMasked = "41.33.12.0", At = now.AddHours(-1) });
        if (await context.CertificateVersions.Where(v => v.State == CertificateVersionState.Superseded).Select(v => v.CertificateId).FirstOrDefaultAsync() is var superseded && superseded != Guid.Empty)
            attempts.Add(new VerificationAttempt { Method = VerificationMethod.Pdf, Result = VerificationResult.OlderVersion, CertificateId = superseded, IpMasked = "156.204.77.0", At = now.AddDays(-3) });
        context.VerificationAttempts.AddRange(attempts);

        var key = $"{now:yyyy}/{now:MM}/{Guid.CreateVersion7():N}.pdf";
        using (var stream = new MemoryStream(SamplePdf))
            await storage.PutAsync(FileBucket.Reports, key, stream, "application/pdf");
        var file = new StoredFile
        {
            Bucket = FileBucket.Reports,
            Key = key,
            ContentType = "application/pdf",
            Size = SamplePdf.Length,
            Sha256 = Convert.ToHexStringLower(System.Security.Cryptography.SHA256.HashData(SamplePdf)),
            OriginalName = "certificate-received.pdf",
        };
        context.Files.Add(file);

        var ceoId = await context.Users.Where(u => u.Email == "ceo@dev.aiaetar.local").Select(u => u.Id).FirstAsync();
        context.VerificationReports.AddRange(
            new VerificationReport
            {
                Name = "Mona Adel",
                Organization = "Red Sea Resorts HR",
                Email = "hr@example.com",
                Note = "A candidate sent this certificate with their CV; the number doesn't show on your site.",
                TriedValue = "TRN-001-2026-99999",
                FileId = file.Id,
                IpMasked = "41.33.12.0",
                CreatedAt = now.AddHours(-5),
                UpdatedAt = now.AddHours(-5),
            },
            new VerificationReport
            {
                Name = "أحمد سمير",
                Email = "ahmed.samir@example.com",
                Note = new string('م', 2000), // the longest note the form takes
                TriedValue = certificates[0].Serial,
                Status = VerificationReportStatus.Reviewed,
                ReviewedById = ceoId,
                ReviewedAt = now.AddDays(-6),
                ReviewNote = "Typo in the serial; the certificate is valid.",
                IpMasked = "197.45.3.0",
                CreatedAt = now.AddDays(-7),
                UpdatedAt = now.AddDays(-6),
            });

        await context.SaveChangesAsync();
    }

    // Sample files: a receipt image and a receipt PDF on two receipts waiting for review, and the supporting
    // document of the corrected certificate. Edge case: an Arabic original file name.
    public static async Task SeedFilesAsync(AiaetarDbContext context, IFileStorage storage)
    {
        if (await context.Files.AnyAsync())
            return;

        var now = DateTime.UtcNow;
        async Task<StoredFile> Store(FileBucket bucket, byte[] bytes, string contentType, string extension, string name)
        {
            var key = $"{now:yyyy}/{now:MM}/{Guid.CreateVersion7():N}{extension}";
            using (var stream = new MemoryStream(bytes))
                await storage.PutAsync(bucket, key, stream, contentType);
            var file = new StoredFile
            {
                Bucket = bucket,
                Key = key,
                ContentType = contentType,
                Size = bytes.Length,
                Sha256 = Convert.ToHexStringLower(System.Security.Cryptography.SHA256.HashData(bytes)),
                OriginalName = name,
            };
            context.Files.Add(file);
            return file;
        }

        var receipts = await context.Enrollments.Where(e => e.PaymentStatus == PaymentStatus.ReceiptSubmitted)
            .OrderBy(e => e.ReceiptSubmittedAt).Take(2).ToListAsync();
        if (receipts.ElementAtOrDefault(0) is { } first)
            first.ReceiptFileId = (await Store(FileBucket.Receipts, SamplePng, "image/png", ".png", "instapay-receipt.png")).Id;
        if (receipts.ElementAtOrDefault(1) is { } second)
            second.ReceiptFileId = (await Store(FileBucket.Receipts, SamplePdf, "application/pdf", ".pdf", "إيصال التحويل.pdf")).Id;

        var correction = await context.CertificateVersions
            .FirstOrDefaultAsync(v => v.CorrectionReason != null && v.SupportingDocumentFileId == null);
        if (correction is not null)
            correction.SupportingDocumentFileId = (await Store(FileBucket.Documents, SamplePdf, "application/pdf", ".pdf", "Memo QA-2026-114.pdf")).Id;

        await context.SaveChangesAsync();
    }

    // Two Excel uploads for the cohort of an issued certificate: one finished (an issued row, a row that failed while
    // running, a row the preview rejected) and one waiting for confirmation (a ready row and a name-mismatch warning).
    // Every row message is stored in both languages.
    public static async Task SeedBulkIssuesAsync(AiaetarDbContext context, IFileStorage storage)
    {
        if (await context.BulkIssueJobs.AnyAsync())
            return;

        var certificate = await context.Certificates.Include(c => c.Versions)
            .Where(c => c.EnrollmentId != null).OrderBy(c => c.CreatedAt).FirstOrDefaultAsync();
        if (certificate is null)
            return;

        var enrollment = await context.Enrollments.FirstAsync(e => e.Id == certificate.EnrollmentId);
        var officerId = await context.Users.Where(u => u.Email == "certificates@dev.aiaetar.local").Select(u => u.Id).FirstAsync();
        var fields = certificate.Versions.OrderByDescending(v => v.Number).First().Fields;
        var now = DateTime.UtcNow;

        async Task<StoredFile> Store(string name, params string[][] rows)
        {
            var bytes = ExcelSheet.Write("Trainees", [BulkIssueService.Headers, .. rows]);
            var key = $"bulk-issues/{Guid.CreateVersion7():N}.xlsx";
            using (var stream = new MemoryStream(bytes))
                await storage.PutAsync(FileBucket.Imports, key, stream, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            var file = new StoredFile
            {
                Bucket = FileBucket.Imports,
                Key = key,
                ContentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                Size = bytes.Length,
                Sha256 = Convert.ToHexStringLower(System.Security.Cryptography.SHA256.HashData(bytes)),
                OriginalName = name,
                UploadedById = officerId,
            };
            context.Files.Add(file);
            return file;
        }

        BulkIssueRow Row(int number, string name, string? nameAr, BulkIssueRowStatus status, params (string En, string Ar)[] problems) => new()
        {
            RowNumber = number, FullName = name, FullNameAr = nameAr, IdNumberMasked = status == BulkIssueRowStatus.Invalid ? null : "•••••••••••" + (1000 + number),
            Status = status, Problems = [.. problems.Select(p => p.En)], ProblemsAr = [.. problems.Select(p => p.Ar)],
            CreatedAt = now.AddDays(-3), UpdatedAt = now.AddDays(-3),
        };

        var finishedRows = new List<BulkIssueRow>
        {
            Row(2, "Mona Adel Hassan", "منى عادل حسن", BulkIssueRowStatus.Succeeded),
            Row(3, "Karim Samir Fathy", "كريم سمير فتحي", BulkIssueRowStatus.Failed, ("The cohort is full.", "الدفعة مكتملة.")),
            Row(4, "Omar", null, BulkIssueRowStatus.Invalid,
                ("Full name (Arabic): Required", "الاسم بالعربية: مطلوب"), ("ID number: Invalid national ID number.", "رقم الهوية: رقم قومي غير صحيح.")),
        };
        finishedRows[0].PersonId = certificate.PersonId;
        finishedRows[0].CertificateId = certificate.Id;
        context.BulkIssueJobs.Add(new BulkIssueJob
        {
            CohortId = enrollment.CohortId,
            TemplateId = certificate.TemplateId,
            Fields = fields,
            FileId = (await Store("cohort-trainees.xlsx")).Id,
            Status = BulkIssueStatus.Completed,
            TotalRows = 3, ProcessedRows = 2, SucceededRows = 1, FailedRows = 1,
            CreatedById = officerId, ConfirmedById = officerId,
            ConfirmedAt = now.AddDays(-3), CompletedAt = now.AddDays(-3),
            CreatedAt = now.AddDays(-3), UpdatedAt = now.AddDays(-3),
            Rows = finishedRows,
        });

        context.BulkIssueJobs.Add(new BulkIssueJob
        {
            CohortId = enrollment.CohortId,
            TemplateId = certificate.TemplateId,
            Fields = fields,
            FileId = (await Store("متدربين الدفعة.xlsx")).Id,
            TotalRows = 2,
            CreatedById = officerId,
            CreatedAt = now.AddHours(-2), UpdatedAt = now.AddHours(-2),
            Rows =
            [
                Row(2, "Youssef Ali", "يوسف علي", BulkIssueRowStatus.Ready),
                Row(3, "Hana Mahmoud", "هنا محمود", BulkIssueRowStatus.Warning,
                    ("The name in the uploaded file differs from the registered name; the registered name is used.",
                        "الاسم في الملف مختلف عن الاسم المسجل، وتم استخدام الاسم المسجل.")),
            ],
        });
        await context.SaveChangesAsync();
    }

    // The document register in every state: a transcript waiting for a second person's approval, a draft report on a
    // facility, an issued assessment with its number and verify code, and a withdrawn follow-up with its reason.
    // Without these the register was empty, so the approvals screen had nothing to approve and the public verify page
    // had nothing to resolve.
    public static async Task SeedDocumentsAsync(AiaetarDbContext context)
    {
        if (await context.Documents.AnyAsync())
            return;

        var now = DateTime.UtcNow;
        var ceoId = await context.Users.Where(u => u.Email == "ceo@dev.aiaetar.local").Select(u => u.Id).FirstAsync();
        var officerId = await context.Users.Where(u => u.Email == "certificates@dev.aiaetar.local").Select(u => u.Id).FirstAsync();
        var people = await context.People.Where(p => p.DeletedAt == null && p.FullNameAr != null)
            .OrderBy(p => p.FullName).Take(2).ToListAsync();
        var facility = await context.Facilities.OrderBy(f => f.Name).FirstAsync();
        if (people.Count < 2)
            return;

        var assessment = new Document
        {
            Kind = DocumentKind.ProfessionalAssessment,
            HolderPersonId = people[1].Id,
            HolderName = people[1].FullName,
            HolderNameAr = people[1].FullNameAr,
            Title = "Professional assessment — qualification level",
            TitleAr = "التقييم المهني — مستوى التأهيل",
            Summary = "Assessment of the candidate's training delivery, planning and evaluation skills. Level: advanced.",
            SummaryAr = "تقييم مهارات تقديم التدريب والتخطيط والتقويم للمتقدّم. المستوى: متقدم.",
            Number = "DOC-PAR-2026-00001",
            VerifyCode = "7Q2M4X8B1K",
            Status = DocumentStatus.Issued,
            IssuedAt = now.AddDays(-20),
            CreatedById = officerId,
            CreatedAt = now.AddDays(-24),
            UpdatedAt = now.AddDays(-20),
        };

        context.Documents.AddRange(
            assessment,
            new Document
            {
                Kind = DocumentKind.ResultsTranscript,
                HolderPersonId = people[0].Id,
                HolderName = people[0].FullName,
                HolderNameAr = people[0].FullNameAr,
                Title = "Results transcript — Training of Trainers",
                TitleAr = "بيان درجات — إعداد المدربين",
                Summary = "Modules: training design (A), delivery (A-), evaluation (B+). Attendance 100%.",
                SummaryAr = "الوحدات: تصميم التدريب (أ)، التقديم (أ-)، التقويم (ب+). الحضور ١٠٠٪.",
                Status = DocumentStatus.PendingApproval,
                CreatedById = officerId,
                CreatedAt = now.AddDays(-2),
                UpdatedAt = now.AddDays(-2),
            },
            new Document
            {
                Kind = DocumentKind.InternalAudit,
                HolderFacilityId = facility.Id,
                HolderName = facility.Name,
                HolderNameAr = facility.NameAr,
                Title = "Internal audit report 2026",
                TitleAr = "تقرير المراجعة الداخلية ٢٠٢٦",
                Summary = "Prepared outside the system and uploaded as a PDF: findings and the corrective actions agreed.",
                SummaryAr = "أُعدّ خارج النظام ورُفع كملف PDF: الملاحظات والإجراءات التصحيحية المتفق عليها.",
                Status = DocumentStatus.Draft,
                CreatedById = officerId,
                CreatedAt = now.AddDays(-1),
                UpdatedAt = now.AddDays(-1),
            },
            new Document
            {
                Kind = DocumentKind.FollowUp,
                HolderFacilityId = facility.Id,
                HolderName = facility.Name,
                HolderNameAr = facility.NameAr,
                Title = "Follow-up and improvement report",
                TitleAr = "تقرير المتابعة والتحسين",
                Summary = "Six-month follow-up after the implementation support visit.",
                SummaryAr = "متابعة بعد ستة أشهر من زيارة دعم التطبيق.",
                Status = DocumentStatus.Withdrawn,
                WithdrawalReason = "Superseded by the report of the second visit.",
                WithdrawnAt = now.AddDays(-40),
                CreatedById = ceoId,
                CreatedAt = now.AddDays(-60),
                UpdatedAt = now.AddDays(-40),
            });

        // The next approval continues after the seeded number, so it never collides with it.
        context.DocumentSerialCounters.Add(new DocumentSerialCounter
        {
            Kind = DocumentKind.ProfessionalAssessment.Code(),
            Year = 2026,
            LastValue = 1,
        });

        await context.SaveChangesAsync();
    }

    // The journal in both states the screens separate: one issue published with an article live on the public site,
    // and one issue still in draft with an article nobody outside can read yet. The categories are the ones the
    // articles are filed under.
    public static async Task SeedMagazineAsync(AiaetarDbContext context)
    {
        if (await context.MagazineIssues.AnyAsync() || await context.MagazineArticles.AnyAsync())
            return;

        var now = DateTime.UtcNow;
        var editorId = await context.Users.Where(u => u.Email == "editor@dev.aiaetar.local").Select(u => u.Id).FirstAsync();

        var categories = new (string Slug, string Name, string NameAr, int Order)[]
        {
            ("training", "Training", "التدريب", 1),
            ("quality", "Quality", "الجودة", 2),
            ("certificates", "Certificates", "الشهادات", 3),
            ("interviews", "Interviews", "حوارات", 4),
            ("reports", "Reports", "تقارير", 5),
            ("events", "Events", "فعاليات", 6),
            ("research", "Research", "أبحاث", 7),
            ("opinion", "Opinion", "رأي", 8),
        }.Select(c => new MagazineCategory
        {
            Slug = c.Slug,
            Name = c.Name,
            NameAr = c.NameAr,
            Order = c.Order,
            CreatedAt = now,
            UpdatedAt = now,
        }).ToList();
        context.MagazineCategories.AddRange(categories);

        var published = new MagazineIssue
        {
            Number = 1,
            Year = 2026,
            Month = 11,
            Title = "Issue 1 — Training that outlives the course",
            TitleAr = "العدد الأول — تدريب يبقى بعد انتهاء الدورة",
            CoverTopic = "What the institute learned from a year of cohorts.",
            CoverTopicAr = "ما تعلّمه المعهد من عام كامل من الدفعات.",
            Status = MagazineIssueStatus.Published,
            PublishedAt = now.AddDays(-10),
            CreatedById = editorId,
            CreatedAt = now.AddDays(-30),
            UpdatedAt = now.AddDays(-10),
        };
        var draft = new MagazineIssue
        {
            Number = 2,
            Year = 2026,
            Month = 12,
            Title = "Issue 2 — The quality file",
            TitleAr = "العدد الثاني — ملف الجودة",
            CoverTopic = "In preparation.",
            CoverTopicAr = "قيد الإعداد.",
            Status = MagazineIssueStatus.Draft,
            CreatedById = editorId,
            CreatedAt = now.AddDays(-4),
            UpdatedAt = now.AddDays(-4),
        };
        context.MagazineIssues.AddRange(published, draft);

        context.MagazineArticles.AddRange(
            new MagazineArticle
            {
                IssueId = published.Id,
                CategoryId = categories[1].Id,
                Slug = "quality-file-in-training",
                Title = "Why the quality file starts with the trainer",
                TitleAr = "لماذا يبدأ ملف الجودة بالمدرب",
                Author = "Dr. Heba Kamal",
                Summary = "A quality file that lives only on paper tells the auditor nothing about the room.",
                SummaryAr = "ملف الجودة الذي يعيش على الورق فقط لا يقول للمراجع شيئًا عن القاعة.",
                BodyHtml = "<p>The quality file is read in two minutes and it says who prepared the session, who reviewed it, and what changed after the review.</p><p>None of that survives if the trainer is the only person who knows it.</p>",
                BodyHtmlAr = "<p>يُقرأ ملف الجودة في دقيقتين ويقول من أعدّ الجلسة، ومن راجعها، وما تغيّر بعد المراجعة.</p><p>ولا يبقى من ذلك شيء إذا كان المدرب هو الشخص الوحيد الذي يعرفه.</p>",
                PageNumber = 4,
                Status = MagazineArticleStatus.Published,
                PublishedAt = now.AddDays(-10),
                CreatedById = editorId,
                CreatedAt = now.AddDays(-20),
                UpdatedAt = now.AddDays(-10),
            },
            new MagazineArticle
            {
                IssueId = draft.Id,
                CategoryId = categories[7].Id,
                Slug = "draft-the-cost-of-a-repeated-course",
                Title = "The cost of a course run twice",
                TitleAr = "تكلفة دورة تُنفَّذ مرتين",
                Author = "Mr. Youssef Adel",
                Summary = "Draft: an argument about repetition, and the numbers behind it.",
                SummaryAr = "مسودة: رأي في تكرار الدورة، والأرقام التي تسنده.",
                BodyHtml = "<p>Draft — not for publication yet.</p>",
                BodyHtmlAr = "<p>مسودة — غير منشورة بعد.</p>",
                Status = MagazineArticleStatus.Draft,
                CreatedById = editorId,
                CreatedAt = now.AddDays(-3),
                UpdatedAt = now.AddDays(-3),
            });

        await context.SaveChangesAsync();
    }

    // One assessment per stage of the sign-off (approved, waiting for quality control, draft stopped by a critical
    // item, draft just opened) and findings in every class and state, one of them overdue and one with no assessment.
    public static async Task SeedAssessmentsAsync(AiaetarDbContext context)
    {
        if (await context.FacilityAssessments.AnyAsync())
            return;

        var now = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);
        var users = await context.Users.Where(u => u.Email!.StartsWith("ceo@") || u.Email!.StartsWith("quality@")).ToDictionaryAsync(u => u.Email!.Split('@')[0], u => u.Id);
        var facilities = await context.Facilities.Where(f => f.IsActive).ToListAsync();
        Guid Facility(string name) => facilities.First(f => f.Name.StartsWith(name)).Id;
        var (redSea, nile, oasis, sinai) = (Facility("Red Sea"), Facility("Nile"), Facility("Oasis"), Facility("Sinai"));

        // Answers the first `reviewed` items as met, except the ones listed.
        List<AssessmentItem> Answers(int reviewed, params (int Position, ItemResult Result, string? Note)[] others) =>
            Enumerable.Range(1, reviewed).Select(position => others.FirstOrDefault(o => o.Position == position) is { Position: > 0 } other
                ? new AssessmentItem { Position = position, Result = other.Result, Note = other.Note }
                : new AssessmentItem { Position = position, Result = ItemResult.Met }).ToList();

        FacilityAssessment New(int serial, Guid facilityId, AssessmentStatus status, int daysAgo, List<AssessmentItem> items) => new()
        {
            FacilityId = facilityId,
            Number = $"FAR-{now.Year}-{serial:000}",
            Type = AssessmentType.IntegratedInternalAudit,
            Stage = ProjectStage.InOperation,
            Status = status,
            AuditDate = today.AddDays(-daysAgo),
            LeadAuditor = "Sample Lead Auditor",
            Standards = ["ISO9001", "ISO45001", "EGLAW"],
            CreatedById = users["quality"],
            CreatedAt = now.AddDays(-daysAgo),
            UpdatedAt = now.AddDays(-daysAgo),
            Items = items,
        };

        var approved = New(1, redSea, AssessmentStatus.Approved, 70, Answers(78,
            (13, ItemResult.Partial, "السجل موجود لكن آخر مراجعة من ٨ شهور"),
            (24, ItemResult.Partial, "لوحتان ناقصتان في غرفة المضخات"),
            (52, ItemResult.Unmet, "لم يتم قياس رضا المقيمين هذا العام"),
            (75, ItemResult.NotApplicable, "لا يوجد حمام سباحة")));
        approved.Owner = "Red Sea Hospitality Group";
        approved.Operator = "Sample Operator";
        approved.FacilitiesManager = "Sample Facilities Services";
        approved.Conclusion = "الموقع يعمل بصورة منتظمة، والملاحظات المتبقية غير حرجة ولها خطة معالجة.";
        approved.ExcludedAreas = new() { ["residents"] = "خارج عقد المراجعة" };
        approved.Plan = [new() { Position = 6, DueOn = today.AddDays(20) }];
        (approved.SubmittedById, approved.SubmittedAt) = (users["quality"], now.AddDays(-68));
        (approved.ReviewedById, approved.ReviewedAt) = (users["ceo"], now.AddDays(-67));
        (approved.ApprovedById, approved.ApprovedAt) = (users["ceo"], now.AddDays(-66));
        approved.FollowUps =
        [
            new() { Kind = FollowUpKind.RegisterUpdate, DueOn = today.AddDays(-36), DoneAt = now.AddDays(-35) },
            new() { Kind = FollowUpKind.FieldVisit, DueOn = today.AddDays(12), Note = "التحقق من لوحات غرفة المضخات" },
            new() { Kind = FollowUpKind.AnnualReview, DueOn = today.AddDays(295) },
        ];

        var waiting = New(2, nile, AssessmentStatus.PendingReview, 9, Answers(78, (47, ItemResult.Partial, "بطاقتان من بطاقات SDS غير محدثتين")));
        (waiting.SubmittedById, waiting.SubmittedAt) = (users["quality"], now.AddDays(-2));

        var stopped = New(3, oasis, AssessmentStatus.Draft, 4, Answers(46,
            (15, ItemResult.Partial, "محضر تسليم المصاعد غير موقّع"),
            (28, ItemResult.Unmet, "لا يوجد تقرير اختبار معتمد لنظام الإنذار"),
            (30, ItemResult.Unmet, "لم يُنفذ تمرين إخلاء")));
        stopped.Type = AssessmentType.PreOperationReadiness;
        stopped.Stage = ProjectStage.PreOperationHandover;

        var opened = New(4, sinai, AssessmentStatus.Draft, 0, []);
        opened.Type = AssessmentType.FollowUp;

        // Halfway through its first round: the owner and the operator answered, a critical question is still open.
        approved.Measurement = new ReadinessMeasurement
        {
            Number = $"MQ-{now.Year}-001",
            CreatedById = users["quality"],
            CreatedAt = now.AddDays(-20),
            UpdatedAt = now.AddDays(-3),
            Answers = MeasurementCatalog.Questions.Take(30).Select(q => q.Code switch
            {
                "OWN-03" => new MeasurementAnswer { Position = q.Position, EvidenceReference = "FT-018", Result = ItemResult.Partial, Note = "تقرير الإطفاء غير مؤرخ", Responsible = "استشاري الحريق", DueOn = today.AddDays(10) },
                "OPR-08" => new MeasurementAnswer { Position = q.Position, Result = ItemResult.Unmet, Note = "سجلات التدريب غير مكتملة" },
                _ => new MeasurementAnswer { Position = q.Position, EvidenceReference = $"DOC-{q.Position:000}", Result = ItemResult.Met },
            }).ToList(),
        };

        context.FacilityAssessments.AddRange(approved, waiting, stopped, opened);

        QualityFinding Finding(string number, FindingClass kind, Guid facilityId, FacilityAssessment? assessment, int? item, string requirement, string evidence, int openedDaysAgo, int? dueInDays) => new()
        {
            Number = $"{number[..3]}-{now.Year}-{number[3..]}",
            Class = kind,
            FacilityId = facilityId,
            Assessment = assessment,
            ItemPosition = item,
            Requirement = requirement,
            Evidence = evidence,
            Responsible = "المشغّل",
            DueOn = dueInDays is { } days ? today.AddDays(days) : null,
            CreatedById = users["quality"],
            CreatedAt = now.AddDays(-openedDaysAgo),
            UpdatedAt = now.AddDays(-openedDaysAgo),
        };

        var closed = Finding("NCR0001", FindingClass.Major, redSea, null, 32, "فحص طفايات الحريق سنويًا", "٤ طفايات انتهى تاريخ فحصها", 130, -100);
        closed.Status = FindingStatus.Closed;
        closed.Resolution = "تم فحص الطفايات وتركيب بطاقات الفحص الجديدة";
        (closed.ResolvedById, closed.ResolvedAt) = (users["quality"], now.AddDays(-105));
        (closed.VerifiedById, closed.ClosedAt) = (users["ceo"], now.AddDays(-102));
        closed.VerificationNote = "تمت معاينة الطفايات بالموقع";

        var awaiting = Finding("NCR0002", FindingClass.Minor, redSea, approved, 52, "قياس رضا المقيمين", "لا يوجد استبيان منفذ خلال العام", 68, 15);
        awaiting.Status = FindingStatus.AwaitingVerification;
        awaiting.Resolution = "تم تنفيذ استبيان وتحليل نتائجه";
        (awaiting.ResolvedById, awaiting.ResolvedAt) = (users["quality"], now.AddDays(-3));

        context.QualityFindings.AddRange(closed, awaiting,
            Finding("NCR0003", FindingClass.Major, oasis, stopped, 28, "اختبار نظام إنذار الحريق واعتماده", "لا يوجد تقرير اختبار من جهة معتمدة", 4, 10),
            Finding("NCR0004", FindingClass.Minor, nile, null, null, "سجل تنظيف خزانات المياه", "آخر تنظيف مسجل من ٩ شهور", 40, -5),
            Finding("OBS0001", FindingClass.Observation, nile, waiting, 47, "إتاحة بطاقات SDS محدثة", "بطاقتان بتاريخ قديم", 9, null),
            Finding("OFI0001", FindingClass.Opportunity, redSea, approved, 13, "مراجعة سجل المخاطر كل ربع سنة", "المراجعة الحالية سنوية", 68, null));

        context.DocumentSerialCounters.AddRange(
            new DocumentSerialCounter { Kind = "FAR", Year = now.Year, LastValue = 4 },
            new DocumentSerialCounter { Kind = "MQ", Year = now.Year, LastValue = 1 },
            new DocumentSerialCounter { Kind = "NCR", Year = now.Year, LastValue = 4 },
            new DocumentSerialCounter { Kind = "OBS", Year = now.Year, LastValue = 1 },
            new DocumentSerialCounter { Kind = "OFI", Year = now.Year, LastValue = 1 });
        await context.SaveChangesAsync();
    }

    // The expenses register in every state the screen works out for itself: paid, overdue (unpaid and past its date),
    // and scheduled (unpaid, not due yet). The overdue one is the invoice a clerk has to chase.
    public static async Task SeedExpensesAsync(AiaetarDbContext context)
    {
        if (await context.Expenses.AnyAsync())
            return;

        var now = DateTime.UtcNow;
        var ceoId = await context.Users.Where(u => u.Email == "ceo@dev.aiaetar.local").Select(u => u.Id).FirstAsync();

        Expense Row(string reference, ExpenseCategory category, string description, decimal amount, DateTime dueAt, DateTime? paidAt) => new()
        {
            Reference = reference,
            Category = category,
            Description = description,
            Amount = amount,
            DueAt = dueAt,
            PaidAt = paidAt,
            CreatedById = ceoId,
            CreatedAt = dueAt.AddDays(-14),
            UpdatedAt = paidAt ?? dueAt.AddDays(-14),
        };

        context.Expenses.AddRange(
            Row("EXP-2026-00116", ExpenseCategory.Venue, "قاعة التدريب — دفعة نوفمبر", 18500m, now.AddDays(-21), now.AddDays(-20)),
            Row("EXP-2026-00117", ExpenseCategory.Printing, "طباعة الشهادات — دفعة ديسمبر", 6400m, now.AddDays(-6), null),
            Row("EXP-2026-00118", ExpenseCategory.Hosting, "استضافة الخدمات — الربع الأول", 3200m, now.AddDays(9), null));
        context.ExpenseSerialCounters.Add(new ExpenseSerialCounter { Year = now.Year, LastValue = 118 });

        await context.SaveChangesAsync();
    }

    // A 1×1 PNG and a one-page blank PDF: real files of their type, small enough to inline.
    private static readonly byte[] SamplePng = Convert.FromBase64String(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==");

    private static readonly byte[] SamplePdf = System.Text.Encoding.ASCII.GetBytes(
        "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
        "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");

    // Every certificate state: issued (and one with a correction, v2), waiting for approval (one with a warning),
    // returned, suspended, revoked and expired. Serials continue from the counters seeded here.
    public static async Task SeedCertificatesAsync(AiaetarDbContext context)
    {
        if (await context.Certificates.AnyAsync())
            return;

        var templates = await context.CertificateTemplates.ToDictionaryAsync(t => t.TypeCode);
        var officerId = await context.Users.Where(u => u.Email == "certificates@dev.aiaetar.local").Select(u => u.Id).FirstAsync();
        var ceoId = await context.Users.Where(u => u.Email == "ceo@dev.aiaetar.local").Select(u => u.Id).FirstAsync();
        var completed = await context.Enrollments
            .Include(e => e.Person).Include(e => e.Cohort).ThenInclude(c => c!.Program)
            .Where(e => e.Status == EnrollmentStatus.Completed && e.PaymentStatus == PaymentStatus.Confirmed)
            .OrderBy(e => e.CreatedAt).ToListAsync();
        var people = await context.People.Where(p => p.DeletedAt == null).OrderBy(p => p.FullName).Take(10).ToListAsync();

        var now = DateTime.UtcNow;
        var serial = 0;
        string NextSerial(string code, int year) => $"{code}-{year}-{++serial:00000}";

        Certificate Make(CertificateTemplate template, Person person, Enrollment? enrollment, CertificateStatus status, DateTime? issuedAt,
            CertificateVersionState versionState, Dictionary<string, string>? fields = null, List<string>? warnings = null)
        {
            var certificate = new Certificate
            {
                TemplateId = template.Id,
                PersonId = person.Id,
                EnrollmentId = enrollment?.Id,
                Status = status,
                CreatedById = officerId,
                CreatedAt = issuedAt?.AddDays(-2) ?? now.AddDays(-1),
            };
            if (issuedAt is { } issued)
            {
                certificate.Serial = NextSerial(template.Code, issued.Year);
                certificate.VerifyCode = System.Security.Cryptography.RandomNumberGenerator.GetString("0123456789ABCDEFGHJKMNPQRSTVWXYZ", 10);
                certificate.IssuedAt = issued;
                certificate.CurrentVersion = 1;
            }

            var approved = versionState == CertificateVersionState.Approved;
            certificate.Versions.Add(new CertificateVersion
            {
                Number = 1,
                State = versionState,
                HolderName = person.FullName,
                HolderNameAr = person.FullNameAr,
                ProgramTitle = enrollment?.Cohort?.Program?.Title,
                ProgramTitleAr = enrollment?.Cohort?.Program?.TitleAr,
                Hours = enrollment?.Cohort?.Program?.Hours,
                StartDate = enrollment?.Cohort?.StartDate,
                EndDate = enrollment?.Cohort?.EndDate,
                Fields = fields ?? [],
                Warnings = warnings ?? [],
                EligibilityConfirmed = true,
                PreparedById = officerId,
                PreparedAt = certificate.CreatedAt,
                SubmittedAt = versionState == CertificateVersionState.Draft ? null : certificate.CreatedAt.AddHours(1),
                DecidedById = approved || versionState == CertificateVersionState.Returned ? ceoId : null,
                DecidedAt = approved ? issuedAt : versionState == CertificateVersionState.Returned ? now.AddHours(-3) : null,
                ReturnReason = versionState == CertificateVersionState.Returned ? "The program dates don't match the cohort record." : null,
            });
            certificate.Events.Add(new CertificateEvent { Type = CertificateEventType.Drafted, ActorId = officerId, At = certificate.CreatedAt, VersionNumber = 1 });
            if (approved)
                certificate.Events.Add(new CertificateEvent { Type = CertificateEventType.Approved, ActorId = ceoId, At = issuedAt!.Value, VersionNumber = 1 });
            return certificate;
        }

        var trn = templates["TRN"];
        var list = new List<Certificate>();

        // Issued TRN certificates for the completed cohort.
        foreach (var enrollment in completed.Take(5))
            list.Add(Make(trn, enrollment.Person!, enrollment, CertificateStatus.Issued, now.AddDays(-50), CertificateVersionState.Approved));

        // Waiting for approval: two clean, one with a warning (kept out of bulk approval).
        foreach (var enrollment in completed.Skip(5).Take(2))
            list.Add(Make(trn, enrollment.Person!, enrollment, CertificateStatus.Draft, null, CertificateVersionState.PendingApproval));
        if (completed.Skip(7).FirstOrDefault() is { } warned)
            list.Add(Make(trn, warned.Person!, warned, CertificateStatus.Draft, null, CertificateVersionState.PendingApproval,
                warnings: ["Certificates.Warning.NoArabicName"]));

        // Returned to the preparer, and a plain draft.
        list.Add(Make(templates["QLF"], people[0], null, CertificateStatus.Draft, null, CertificateVersionState.Returned, new() { ["field"] = "Hotel Operations" }));
        list.Add(Make(templates["SPL"], people[1], null, CertificateStatus.Draft, null, CertificateVersionState.Draft, new() { ["field"] = "Front Office" }));

        // Suspended, revoked and expired.
        var suspended = Make(templates["AUD"], people[2], null, CertificateStatus.Suspended, now.AddDays(-200), CertificateVersionState.Approved, new() { ["field"] = "ISO 9001:2015" });
        suspended.SuspensionReason = SuspensionReason.SeriousNonconformity;
        suspended.SuspendedAt = now.AddDays(-5);
        var revoked = Make(templates["CMP"], people[3], null, CertificateStatus.Revoked, now.AddDays(-150), CertificateVersionState.Approved,
            new() { ["field"] = "Housekeeping", ["level"] = "Advanced" });
        revoked.RevocationReason = RevocationReason.MaterialError;
        revoked.RevokedAt = now.AddDays(-20);
        var expired = Make(templates["QLF"], people[4], null, CertificateStatus.Issued, now.AddMonths(-13), CertificateVersionState.Approved, new() { ["field"] = "First Aid" });
        expired.ExpiresAt = now.AddMonths(-1);
        list.AddRange([suspended, revoked, expired]);

        // A corrected certificate: v1 superseded, v2 approved with the fixed Arabic name.
        var corrected = Make(templates["APP"], people[5], null, CertificateStatus.Issued, now.AddDays(-90), CertificateVersionState.Approved,
            new() { ["reason"] = "Outstanding contribution to the 2026 training season" });
        var v1 = corrected.Versions.First();
        v1.State = CertificateVersionState.Superseded;
        corrected.Versions.Add(new CertificateVersion
        {
            Number = 2,
            State = CertificateVersionState.Approved,
            HolderName = v1.HolderName,
            HolderNameAr = v1.HolderNameAr + " (مصحح)",
            Fields = new(v1.Fields),
            EligibilityConfirmed = true,
            CorrectionReason = "Arabic name misspelled",
            SupportingDocumentRef = "Memo QA-2026-114",
            PreparedById = officerId,
            PreparedAt = now.AddDays(-30),
            SubmittedAt = now.AddDays(-30),
            DecidedById = ceoId,
            DecidedAt = now.AddDays(-29),
        });
        corrected.CurrentVersion = 2;
        list.Add(corrected);

        // Approved versions (current and superseded) get their PDF from CertificatePdfJob once the API is up.
        foreach (var version in list.SelectMany(c => c.Versions)
                     .Where(v => v.State is CertificateVersionState.Approved or CertificateVersionState.Superseded))
            version.PdfStatus = PdfStatus.Pending;

        context.Certificates.AddRange(list);

        // Counters continue after the seeded serials, so the next approval doesn't collide.
        var codes = templates.Values.ToDictionary(t => t.Id, t => t.Code);
        foreach (var group in list.Where(c => c.Serial is not null).GroupBy(c => (Code: codes[c.TemplateId], Year: c.IssuedAt!.Value.Year)))
            context.CertificateSerialCounters.Add(new CertificateSerialCounter { TemplateCode = group.Key.Code, Year = group.Key.Year, LastValue = serial });

        await context.SaveChangesAsync();
    }

    // The site's own catalogue, as in the prototype.
    private static readonly (string Code, string En, string Ar, ProgramCategory Category, int Hours, decimal Fee, int? Validity,
        ProgramDelivery Delivery, ProgramLevel Level, string? Image)[] Catalog =
    [
        ("PRG-DIP-001", "Hotel & Hospitality Management", "إدارة الفنادق والضيافة", ProgramCategory.Diploma, 120, 9500, null, ProgramDelivery.Blended, ProgramLevel.Intermediate, "/images/hotel.png"),
        ("PRG-DIP-004", "Internal Supervision & Quality Management", "الإشراف الداخلي وإدارة الجودة", ProgramCategory.Diploma, 96, 8500, null, ProgramDelivery.Onsite, ProgramLevel.Intermediate, "/images/quality.png"),
        ("PRG-DIP-014", "Tourism & Hotel Quality & Accreditation", "الجودة والاعتمادية السياحية والفندقية", ProgramCategory.Diploma, 96, 8500, null, ProgramDelivery.Blended, ProgramLevel.Advanced, "/images/public.png"),
        ("PRG-DIP-009", "Tourism Security & Safety", "الأمن والسلامة السياحية", ProgramCategory.Diploma, 80, 7000, null, ProgramDelivery.Onsite, ProgramLevel.Intermediate, "/images/events.png"),
        ("PRG-CRS-019", "Customer Service Skills", "مهارات خدمة العملاء", ProgramCategory.Course, 24, 2500, null, ProgramDelivery.Onsite, ProgramLevel.Basic, "/images/marketing.png"),
        ("PRG-CRS-027", "Quality & Accreditation Fundamentals", "أساسيات الجودة والاعتمادية", ProgramCategory.Course, 30, 3000, null, ProgramDelivery.Blended, ProgramLevel.Basic, "/images/hr.png"),
        ("PRG-CRS-025", "First Aid & Occupational Safety", "الإسعافات الأولية والسلامة المهنية", ProgramCategory.Course, 16, 1800, 12, ProgramDelivery.Onsite, ProgramLevel.Basic, "/images/food.png"),
        ("PRG-ONL-002", "Security & Safety (Online)", "الأمن والسلامة (أونلاين)", ProgramCategory.Online, 40, 1500, null, ProgramDelivery.Online, ProgramLevel.Basic, null),
    ];

    public static async Task SeedProgramsAsync(AiaetarDbContext context)
    {
        if (await context.Programs.AnyAsync())
            return;

        var programs = Catalog.Select(c => new TrainingProgram
        {
            Code = c.Code,
            Title = c.En,
            TitleAr = c.Ar,
            Description = $"{c.En}: a {c.Hours}-hour program by the institute.",
            DescriptionAr = $"{c.Ar}: برنامج من {c.Hours} ساعة يقدمه المعهد.",
            Category = c.Category,
            Status = ProgramStatus.Published,
            Hours = c.Hours,
            Fee = c.Fee,
            ValidityMonths = c.Validity,
            Delivery = c.Delivery,
            Level = c.Level,
            SiteCategory = ProgramSiteCategories.For(c.Category),
            ImagePath = c.Image,
        }).ToList();

        // Edge cases: a draft the public site must not show, and an archived program.
        programs.Add(new TrainingProgram { Code = "PRG-CRS-030", Title = "Revenue Management (draft)", TitleAr = "إدارة الإيرادات (مسودة)", Category = ProgramCategory.Course, Status = ProgramStatus.Draft, Hours = 20, Fee = 2200, Delivery = ProgramDelivery.Onsite, Level = ProgramLevel.Advanced, SiteCategory = ProgramSiteCategory.Engineering });
        programs.Add(new TrainingProgram { Code = "PRG-CRS-001", Title = "Front Office Basics (archived)", TitleAr = "أساسيات المكتب الأمامي (مؤرشف)", Category = ProgramCategory.Course, Status = ProgramStatus.Archived, Hours = 12, Fee = 0 });
        // Published, with no hours recorded: the public card must show no duration at all rather than a zero or a dash,
        // and the end-to-end proof needs one such program the catalogue really publishes.
        programs.Add(new TrainingProgram { Code = "PRG-CRS-032", Title = "Tourism Marketing Essentials", TitleAr = "أساسيات التسويق السياحي", Category = ProgramCategory.Course, Status = ProgramStatus.Published, Hours = null, Fee = 3200, Delivery = ProgramDelivery.Onsite, Level = ProgramLevel.Basic, SiteCategory = ProgramSiteCategories.For(ProgramCategory.Course) });

        var hotel = programs[0];
        string[][] modules =
        [
            ["Hospitality industry overview", "مدخل إلى صناعة الضيافة"], ["Front office operations", "عمليات المكتب الأمامي"],
            ["Housekeeping management", "إدارة الإشراف الداخلي"], ["Food & beverage service", "خدمة الأغذية والمشروبات"],
            ["Revenue and cost control", "الإيرادات والرقابة على التكاليف"],
        ];
        for (var i = 0; i < modules.Length; i++)
            hotel.Modules.Add(new ProgramModule { Order = i + 1, Title = modules[i][0], TitleAr = modules[i][1], Hours = 24 });

        context.Programs.AddRange(programs);
        await context.SaveChangesAsync();

        var trainers = await context.People.Where(p => p.DeletedAt == null && p.Roles.Any(r => r.Role == PersonRoleType.Trainer)).OrderBy(p => p.FullName).ToListAsync();
        var trainees = await context.People.Where(p => p.DeletedAt == null && p.Roles.Any(r => r.Role == PersonRoleType.Trainee)).OrderBy(p => p.FullName).ToListAsync();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var ceoId = await context.Users.Where(u => u.Email == "ceo@dev.aiaetar.local").Select(u => u.Id).FirstAsync();

        Cohort NewCohort(TrainingProgram program, int number, CohortStatus status, int startOffsetDays, int lengthDays, CohortType type = CohortType.Open) => new()
        {
            ProgramId = program.Id,
            Program = program,
            Code = $"{program.Code}-{today.AddDays(startOffsetDays).Year}-{number:00}",
            Type = type,
            Status = status,
            StartDate = today.AddDays(startOffsetDays),
            EndDate = today.AddDays(startOffsetDays + lengthDays),
            Location = "Hurghada",
            LocationAr = "الغردقة",
            Capacity = 30,
        };

        var finished = NewCohort(hotel, 1, CohortStatus.Completed, -120, 60);
        var running = NewCohort(programs[4], 1, CohortStatus.InProgress, -10, 20);
        var upcoming = NewCohort(hotel, 2, CohortStatus.Open, 21, 60);
        var onlineOpen = NewCohort(programs[7], 1, CohortStatus.Open, 7, 30);
        onlineOpen.Location = "Online";
        onlineOpen.LocationAr = "أونلاين";
        onlineOpen.Fee = 1200; // cohort-level price override
        onlineOpen.Capacity = 3; // nearly full, to exercise capacity
        var facility = NewCohort(programs[6], 1, CohortStatus.InProgress, -3, 2, CohortType.Contract);
        facility.FacilityName = "Red Sea Resort Group";
        facility.FacilityNameAr = "مجموعة منتجعات البحر الأحمر";
        facility.ContractAmount = 45000;
        facility.Capacity = null;
        var cancelled = NewCohort(programs[5], 1, CohortStatus.Cancelled, 14, 10);

        Cohort[] cohorts = [finished, running, upcoming, onlineOpen, facility, cancelled];
        foreach (var (cohort, i) in cohorts.Select((c, i) => (c, i)))
        {
            if (trainers.Count > 0)
                cohort.Trainers.Add(new CohortTrainer { PersonId = trainers[i % trainers.Count].Id });
        }

        context.Cohorts.AddRange(cohorts);

        // Every payment state, oldest receipt first, plus a discount with its reason and an amount that differs.
        var now = DateTime.UtcNow;
        Enrollment Enroll(Cohort cohort, Person person, PaymentStatus status, decimal? paid = null, decimal discount = 0, string? reason = null, int receiptHoursAgo = 0)
        {
            var fee = cohort.Type == CohortType.Contract ? 0 : cohort.Fee ?? cohort.Program!.Fee;
            return new Enrollment
            {
                CohortId = cohort.Id,
                PersonId = person.Id,
                Fee = fee,
                DiscountAmount = discount,
                DiscountReason = reason,
                PaymentStatus = status,
                PaidAmount = paid,
                PaymentRef = status is PaymentStatus.Unpaid ? null : $"IP{Math.Abs(person.Id.GetHashCode()) % 100_000_000:00000000}",
                ReceiptSubmittedAt = status is PaymentStatus.Unpaid ? null : now.AddHours(-receiptHoursAgo),
                PaymentDecidedAt = status is PaymentStatus.Confirmed or PaymentStatus.Rejected ? now.AddHours(-receiptHoursAgo + 1) : null,
                PaymentDecidedById = status is PaymentStatus.Confirmed or PaymentStatus.Rejected ? ceoId : null,
                PaymentRejectionReason = status == PaymentStatus.Rejected ? "The transfer amount is not visible in the receipt." : null,
                Status = cohort.Status == CohortStatus.Completed ? EnrollmentStatus.Completed : EnrollmentStatus.Registered,
                CompletedAt = cohort.Status == CohortStatus.Completed ? now.AddDays(-60) : null,
            };
        }

        var t = new Queue<Person>(trainees);
        var enrollments = new List<Enrollment>();
        for (var i = 0; i < 8 && t.Count > 0; i++)
            enrollments.Add(Enroll(finished, t.Dequeue(), PaymentStatus.Confirmed, finished.Program!.Fee, receiptHoursAgo: 2900));
        enrollments.Add(Enroll(running, t.Dequeue(), PaymentStatus.Confirmed, 2500, receiptHoursAgo: 300));
        enrollments.Add(Enroll(running, t.Dequeue(), PaymentStatus.ReceiptSubmitted, 2500, receiptHoursAgo: 50));
        enrollments.Add(Enroll(running, t.Dequeue(), PaymentStatus.ReceiptSubmitted, 2000, receiptHoursAgo: 30)); // paid less than due
        enrollments.Add(Enroll(running, t.Dequeue(), PaymentStatus.ReceiptSubmitted, 1250, 1250, "Staff family grant (50%)", receiptHoursAgo: 5));
        enrollments.Add(Enroll(running, t.Dequeue(), PaymentStatus.Rejected, receiptHoursAgo: 70));
        enrollments.Add(Enroll(running, t.Dequeue(), PaymentStatus.Unpaid));
        enrollments.Add(Enroll(upcoming, t.Dequeue(), PaymentStatus.Unpaid));
        enrollments.Add(Enroll(upcoming, t.Dequeue(), PaymentStatus.ReceiptSubmitted, 9500, receiptHoursAgo: 1));
        enrollments.Add(Enroll(onlineOpen, t.Dequeue(), PaymentStatus.Unpaid));
        enrollments.Add(Enroll(onlineOpen, t.Dequeue(), PaymentStatus.Unpaid));
        for (var i = 0; i < 6 && t.Count > 0; i++)
            enrollments.Add(Enroll(facility, t.Dequeue(), PaymentStatus.Unpaid)); // waiting for the facility's single payment

        context.Enrollments.AddRange(enrollments);
        await context.SaveChangesAsync();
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
        var users = new List<(User User, string? Role)>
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

            // Two states the users screen needs and nothing else produces: an invitation nobody has accepted yet (the
            // row offers "resend the invitation" instead of a password), and an account that holds nothing at all, so
            // the sidebar has no section to draw and every register is closed to it.
            // Not "invited@": NotificationTests creates an account at that address itself, and the test host seeds
            // these rows too, so the two would collide with "an account with this email already exists".
            (Make("invitee@dev.aiaetar.local", "Invited Officer", "موظف مدعو", PreferredLanguage.Ar), RoleTemplates.Editor),
            (Make("empty@dev.aiaetar.local", "Empty Account", "حساب فارغ", PreferredLanguage.Ar), null),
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
            // The invited account has no password yet: that is what "pending invitation" is in this system.
            if (user.Email != "invitee@dev.aiaetar.local")
                user.PasswordHash = hasher.HashPassword(user, DevPassword);
            context.Users.Add(user);
            if (role is not null)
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

    // The facilities the institute deals with (R1b): the contract cohorts' organisations and the facility certificate
    // holders, with the edge cases the registry screens must survive.
    public static async Task SeedFacilitiesAsync(AiaetarDbContext context)
    {
        if (await context.Facilities.AnyAsync()) return;

        var now = DateTime.UtcNow;
        Facility New(string name, string? nameAr, string? register, string? activity, string? activityAr) => new()
        {
            Name = name,
            NameAr = nameAr,
            CommercialRegister = register,
            Activity = activity,
            ActivityAr = activityAr,
            SearchText = string.Join(' ', new[] { name, nameAr, register, activity, activityAr }.Where(v => !string.IsNullOrWhiteSpace(v))).ToLowerInvariant(),
            CreatedAt = now,
            UpdatedAt = now,
        };

        var redSea = New("Red Sea Hospitality Group", "مجموعة البحر الأحمر للضيافة", "CR-2019-44821", "Hotels and resorts", "فنادق ومنتجعات");
        redSea.Email = "quality@redseahospitality.example";
        redSea.Phone = "+20653440011";
        redSea.Address = "Corniche Road, Hurghada";
        redSea.AddressAr = "طريق الكورنيش، الغردقة";
        redSea.Sites = "Hurghada resort, Sahl Hasheesh branch";
        redSea.SitesAr = "منتجع الغردقة، فرع سهل حشيش";

        var nile = New("Nile Catering Services", "النيل لخدمات التموين", "CR-2021-77105", "Food service and catering", "خدمات التموين والأغذية");
        nile.Email = "ops@nilecatering.example";
        nile.Phone = "+20227334455";
        nile.Sites = "Central kitchen, Zamalek outlet";
        nile.SitesAr = "المطبخ المركزي، فرع الزمالك";

        var oasis = New("Oasis Travel", "واحة للسفر", null, "Travel and tourism", "سفر وسياحة");

        // Edge cases: retired (still holds its register and its issued certificates), a 200-character name in both
        // languages, and a facility with no contact details at all.
        var retired = New("Delta Tours (retired)", "دلتا تورز", "CR-2015-10022", "Travel agency", "وكالة سفر");
        retired.IsActive = false;

        var longName = New(new string('A', 200), new string('ب', 200), "CR-2024-99999", "Hospitality training", "تدريب فندقي");
        var bare = New("Sinai Diving Centre", "مركز سيناء للغوص", null, "Diving and water sports", "غوص ورياضات مائية");

        context.Facilities.AddRange(redSea, nile, oasis, retired, longName, bare);
        await context.SaveChangesAsync();
    }

    // The trainers page: the same three profiles the site used to carry as copy in its own source, so the page has
    // something to show in development and the end-to-end suite has a published profile and a draft to tell apart.
    public static async Task SeedTrainersAsync(AiaetarDbContext context)
    {
        if (await context.TrainerProfiles.AnyAsync())
            return;

        context.TrainerProfiles.AddRange(
            new TrainerProfile
            {
                FullName = "Farahat Ahmed Nassar",
                FullNameAr = "فرحات أحمد نصار",
                Title = "Quality Manager - AIAETAR",
                TitleAr = "مدير الجودة - المعهد الأمريكي",
                Bio = "Quality management professional with more than 25 years in integrated management systems, ISO implementation and auditing, and hospitality development.",
                BioAr = "خبير إدارة جودة بخبرة تتجاوز 25 عاماً في نظم الإدارة المتكاملة وتطبيق معايير ISO والتدقيق وتطوير قطاع الضيافة.",
                DisplayOrder = 1,
                IsPublished = true,
            },
            new TrainerProfile
            {
                FullName = "Abdelkreem El-Behery",
                FullNameAr = "عبدالكريم البحيري",
                Title = "Financial Systems & Accounts Reviewer",
                TitleAr = "مراجع النظم المالية والحسابات",
                Bio = "Senior consultant in financial systems and accounting review, with wide experience in governance, auditing controls and institutional financial compliance.",
                BioAr = "استشاري متخصص في مراجعة النظم المالية والحسابات بخبرة واسعة في الحوكمة والرقابة والامتثال المالي المؤسسي.",
                DisplayOrder = 2,
                IsPublished = true,
            },
            new TrainerProfile
            {
                // A draft: it must never appear on the public page.
                FullName = "Dr. Mohamed Khattab",
                FullNameAr = "دكتور محمد خطاب",
                Title = "Food Safety Consultant",
                TitleAr = "استشاري أمن وسلامة الغذاء",
                DisplayOrder = 3,
                IsPublished = false,
            });

        await context.SaveChangesAsync();
    }

    // The about page's leadership block: the four people the site carries today, plus one draft so the page and the
    // dashboard both have a state they must not show. No photos here: the block has to look right without them, and
    // development is where that is cheapest to see.
    public static async Task SeedTeamAsync(AiaetarDbContext context)
    {
        if (await context.TeamMemberProfiles.AnyAsync())
            return;

        context.TeamMemberProfiles.AddRange(
            new TeamMemberProfile
            {
                FullName = "Farahat Ahmed Nassar",
                FullNameAr = "فرحات أحمد نصار",
                Title = "Quality Manager - AIAETAR",
                TitleAr = "مدير الجودة - المعهد الأمريكي",
                Bio = "Quality management professional with more than 25 years in integrated management systems, ISO implementation and auditing, and hospitality development.",
                BioAr = "خبير إدارة جودة بخبرة تتجاوز 25 عاماً في نظم الإدارة المتكاملة وتطبيق معايير ISO والتدقيق وتطوير قطاع الضيافة.",
                DisplayOrder = 1,
                IsPublished = true,
            },
            new TeamMemberProfile
            {
                FullName = "Abdelkreem El-Behery",
                FullNameAr = "عبدالكريم البحيري",
                Title = "Financial Systems & Accounts Reviewer",
                TitleAr = "مراجع النظم المالية والحسابات",
                Bio = "Senior consultant in financial systems and accounting review, with wide experience in governance, auditing controls and institutional financial compliance.",
                BioAr = "استشاري متخصص في مراجعة النظم المالية والحسابات بخبرة واسعة في الحوكمة والرقابة والتمويل المؤسسي.",
                DisplayOrder = 2,
                IsPublished = true,
            },
            new TeamMemberProfile
            {
                FullName = "Dr. Mohamed Khattab",
                FullNameAr = "دكتور محمد خطاب",
                Title = "Food Safety Consultant",
                TitleAr = "استشاري أمن وسلامة الغذاء",
                DisplayOrder = 3,
                IsPublished = true,
            },
            new TeamMemberProfile
            {
                FullName = "Chef Jehad El-Deen Mohamed Ahmed",
                FullNameAr = "الشيف جهاد الدين محمد أحمد",
                Title = "Culinary & Kitchen Operations Trainer",
                TitleAr = "مدرب فنون الطهي وتشغيل المطابخ",
                DisplayOrder = 4,
                IsPublished = true,
            },
            new TeamMemberProfile
            {
                // A draft: it must never appear on the public block.
                FullName = "Pending Appointment",
                Title = "To be announced",
                DisplayOrder = 5,
                IsPublished = false,
            });

        await context.SaveChangesAsync();
    }
}
