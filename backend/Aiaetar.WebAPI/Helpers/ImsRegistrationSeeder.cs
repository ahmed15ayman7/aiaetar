using Microsoft.EntityFrameworkCore;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;

namespace Aiaetar.WebAPI.Helpers;

// Live database only. The IMS diploma had a registration page written into the website, whose address is printed in QR
// codes, and its requests arrived as contact messages. This creates the same page as a record the first time, and on
// every start moves such messages to it. What staff changed, closed or deleted since is left alone.
public static class ImsRegistrationSeeder
{
    private const string Code = "PRG-DIP-IMS";
    private const string Marker = "تسجيل في الدبلومة المهنية في نظم الإدارة المتكاملة (IMS)";
    private const string NotesLabel = "\nملاحظات: ";

    private static readonly (string Title, string TitleAr, string Text, string TextAr)[] Modules =
    [
        ("ISO 9001:2015: Quality management", "ISO 9001:2015: إدارة الجودة",
            "Clause-by-clause understanding, the process approach, risk-based thinking and continuous improvement.",
            "فهم بنود المواصفة بنداً بنداً، ومنهج العمليات، والتفكير المبني على المخاطر، والتحسين المستمر."),
        ("ISO 14001:2015: Environmental management", "ISO 14001:2015: الإدارة البيئية",
            "Environmental aspects and impacts matrix, compliance obligations and emergency preparedness.",
            "مصفوفة الجوانب والتأثيرات البيئية، والالتزامات القانونية، والاستعداد للطوارئ."),
        ("ISO 45001:2018: Occupational health & safety", "ISO 45001:2018: السلامة والصحة المهنية",
            "Hazard identification, risk assessment and control (HIRARC), incident investigation and root cause analysis.",
            "تحديد المخاطر وتقييمها والسيطرة عليها (HIRARC)، والتحقيق في الحوادث، وتحليل السبب الجذري."),
        ("IMS integration", "تكامل نظم الإدارة",
            "The common Annex SL structure, one integrated policy and unified procedures.",
            "الهيكل الموحد Annex SL، وسياسة متكاملة واحدة، وإجراءات موحدة."),
        ("Internal auditing", "المراجعة الداخلية",
            "Auditing to ISO 19011:2018, checklists, non-conformity reports, management review and mock audits.",
            "المراجعة وفق ISO 19011:2018، وقوائم الفحص، وتقارير عدم المطابقة، ومراجعة الإدارة، ومحاكاة عملية للمراجعة."),
    ];

    public static async Task SeedAsync(AiaetarDbContext context, ILogger logger)
    {
        if (!await context.Programs.IgnoreQueryFilters().AnyAsync(p => p.Code == Code)
            && !await context.RegistrationPages.IgnoreQueryFilters().AnyAsync(p => p.Slug == "ims"))
        {
            context.RegistrationPages.Add(NewPage(DateTime.UtcNow));
            await context.SaveChangesAsync();
            logger.LogInformation("Created the IMS diploma and its registration page");
        }

        var page = await context.RegistrationPages.FirstOrDefaultAsync(p => p.Program!.Code == Code);
        var messages = await context.ContactMessages.Where(m => m.Message.StartsWith(Marker)).ToListAsync();
        if (page is null || messages.Count == 0)
            return;

        // Added and removed in one save, so a request is never lost or doubled.
        context.Registrations.AddRange(messages.Select(m => ToRegistration(m, page)));
        context.ContactMessages.RemoveRange(messages);
        await context.SaveChangesAsync();
        logger.LogInformation("Moved {Count} IMS registrations out of the contact messages", messages.Count);
    }

    // Draft: the program's own page in the catalogue stays the institute's decision; the registration page works either way.
    private static RegistrationPage NewPage(DateTime now) => new()
    {
        Slug = "ims",
        IsOpen = true,
        FeeTextAr = "350 دولار",
        FeeText = "350 USD",
        ReceivesAr = "ثلاث شهادات تدريب منفصلة: ISO 9001 وISO 14001 وISO 45001.\nدبلومة مهنية واحدة في نظم الإدارة المتكاملة بواقع 60 ساعة.\nشهادات تحمل ختم الجمهورية من الهيئة المصرية العامة للمواصفات والجودة، وموقّعة من الرئيس التنفيذي للمعهد.\nشهادات يمكن التحقق منها عبر الإنترنت.\nالرسوم تشمل بوابة التحقق من الشهادة. التصديق والشحن اختياريان ولهما رسوم إضافية.",
        Receives = "Three individual training certificates: ISO 9001, ISO 14001 and ISO 45001.\nOne 60-hour Professional Diploma in Integrated Management Systems.\nCertificates bearing the Seal of the Republic from the Egyptian Organization for Standardization and Quality (EOS), signed by the Executive President of AIAETAR.\nCertificates that can be verified online.\nThe verification portal is included. Attestation and shipping are optional and carry extra fees.",
        Questions =
        [
            new() { LabelAr = "دولة الإقامة", Label = "Country of residence", Type = RegistrationQuestionType.Text, Required = true },
            new() { LabelAr = "الوظيفة", Label = "Job title", Type = RegistrationQuestionType.Text, Required = true },
            new() { LabelAr = "جهة العمل", Label = "Employer", Type = RegistrationQuestionType.Text, Required = false },
            new() { LabelAr = "ملاحظات", Label = "Notes", Type = RegistrationQuestionType.LongText, Required = false },
        ],
        CreatedAt = now,
        UpdatedAt = now,
        Program = new TrainingProgram
        {
            Code = Code,
            Title = "Professional Diploma in Integrated Management Systems (IMS)",
            TitleAr = "الدبلومة المهنية في نظم الإدارة المتكاملة (IMS)",
            Description = "Build your competence, advance your career. Quality, environment and occupational health & safety in one applied programme, issued by AIAETAR.\n60 professional hours over 5 intensive days, covering ISO 9001, ISO 14001 and ISO 45001.\nWho it is for: Quality assurance and control professionals, occupational safety officers, environment and sustainability specialists, and operations managers and team leaders.",
            DescriptionAr = "طوّر كفاءتك وارتقِ بمسارك المهني. الجودة والبيئة والسلامة والصحة المهنية في برنامج تطبيقي واحد يصدره معهد AIAETAR.\n60 ساعة مهنية في 5 أيام تدريب مكثفة، تغطي ISO 9001 وISO 14001 وISO 45001.\nلمن هذه الدبلومة: العاملون في توكيد الجودة وضبطها، ومسؤولو السلامة والصحة المهنية، ومتخصصو البيئة والاستدامة، ومديرو العمليات وقادة الفرق.",
            Category = ProgramCategory.Diploma,
            Status = ProgramStatus.Draft,
            Hours = 60,
            Modules = Modules.Select((m, i) => new ProgramModule
            {
                Order = i + 1, Title = m.Title, TitleAr = m.TitleAr, Objectives = m.Text, ObjectivesAr = m.TextAr,
            }).ToList(),
        },
    };

    // The marker, then one labelled line per answer; the notes last, because they may run over several lines.
    private static Registration ToRegistration(ContactMessage message, RegistrationPage page)
    {
        var notesAt = message.Message.IndexOf(NotesLabel, StringComparison.Ordinal);
        var lines = (notesAt < 0 ? message.Message : message.Message[..notesAt]).Split('\n');
        string Line(string label) =>
            lines.FirstOrDefault(l => l.StartsWith(label, StringComparison.Ordinal))?[label.Length..].Trim() ?? string.Empty;
        (string Question, string Value)[] answers =
        [
            ("دولة الإقامة", Line("الدولة: ")), ("الوظيفة", Line("الوظيفة: ")), ("جهة العمل", Line("جهة العمل: ")),
            ("ملاحظات", notesAt < 0 ? string.Empty : message.Message[(notesAt + NotesLabel.Length)..].Trim()),
        ];

        return new Registration
        {
            Id = message.Id,
            PageId = page.Id,
            Name = message.Name,
            Email = message.Email,
            Phone = message.Phone,
            // A question staff reworded or removed since keeps the answer under its old words.
            Answers = answers.Select(a => new RegistrationAnswer
            {
                QuestionId = page.Questions.FirstOrDefault(q => q.LabelAr == a.Question)?.Id ?? Guid.CreateVersion7(),
                Question = a.Question,
                Value = a.Value,
            }).ToList(),
            Status = message.Status == ContactMessageStatus.Handled ? RegistrationStatus.Contacted : RegistrationStatus.New,
            CreatedAt = message.CreatedAt,
            UpdatedAt = message.UpdatedAt,
        };
    }
}
