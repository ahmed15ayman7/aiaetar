using System.Text;

using Aiaetar.Services.Helper;

namespace Aiaetar.Services.Services.PeopleService.Rules;

// The English-name suggestion (scope: typed by hand, with a suggestion). Common Egyptian names use their usual
// spelling; anything else gets a letter-by-letter guess that staff correct. Passport holders' names are typed
// exactly as on the passport, so the UI shouldn't offer this for them.
public static class ArabicNameTransliterator
{
    private static readonly Dictionary<string, string> CommonNames = new()
    {
        ["محمد"] = "Mohamed", ["احمد"] = "Ahmed", ["محمود"] = "Mahmoud", ["مصطفي"] = "Mostafa", ["مصطفى"] = "Mostafa",
        ["علي"] = "Ali", ["حسن"] = "Hassan", ["حسين"] = "Hussein", ["ابراهيم"] = "Ibrahim", ["اسماعيل"] = "Ismail",
        ["عبدالله"] = "Abdallah", ["عبد الله"] = "Abdallah", ["عبدالرحمن"] = "Abdelrahman", ["عبد الرحمن"] = "Abdelrahman",
        ["عبدالعزيز"] = "Abdelaziz", ["عبد العزيز"] = "Abdelaziz", ["عبدالحميد"] = "Abdelhamid", ["عبد الحميد"] = "Abdelhamid",
        ["عمر"] = "Omar", ["عمرو"] = "Amr", ["خالد"] = "Khaled", ["يوسف"] = "Youssef", ["كريم"] = "Karim",
        ["طارق"] = "Tarek", ["هشام"] = "Hesham", ["ياسر"] = "Yasser", ["سامح"] = "Sameh", ["شريف"] = "Sherif",
        ["وليد"] = "Walid", ["عادل"] = "Adel", ["عماد"] = "Emad", ["ايمن"] = "Ayman", ["اشرف"] = "Ashraf",
        ["سعيد"] = "Said", ["فرحات"] = "Farhat", ["مجدي"] = "Magdy", ["حمدي"] = "Hamdy", ["رامي"] = "Ramy",
        ["سيد"] = "Sayed", ["السيد"] = "El-Sayed", ["جمال"] = "Gamal", ["كمال"] = "Kamal", ["فتحي"] = "Fathy",
        ["صلاح"] = "Salah", ["نبيل"] = "Nabil", ["ماجد"] = "Maged", ["مينا"] = "Mina", ["جرجس"] = "Girgis",
        ["بيتر"] = "Peter", ["مايكل"] = "Michael", ["ابانوب"] = "Abanoub", ["زياد"] = "Ziad", ["مروان"] = "Marwan",
        ["فاطمه"] = "Fatma", ["فاطمة"] = "Fatma", ["مريم"] = "Mariam", ["نورا"] = "Noura", ["نور"] = "Nour",
        ["سارة"] = "Sara", ["ساره"] = "Sara", ["هبة"] = "Heba", ["هبه"] = "Heba", ["منى"] = "Mona", ["مني"] = "Mona",
        ["ياسمين"] = "Yasmine", ["دينا"] = "Dina", ["رانيا"] = "Rania", ["اسماء"] = "Asmaa", ["امنية"] = "Omnia",
        ["امنيه"] = "Omnia", ["ايمان"] = "Eman", ["شيماء"] = "Shaimaa", ["نهى"] = "Noha", ["نهي"] = "Noha",
        ["ليلى"] = "Laila", ["ليلي"] = "Laila", ["سلمى"] = "Salma", ["سلمي"] = "Salma", ["هدى"] = "Hoda", ["هدي"] = "Hoda",
        ["مي"] = "Mai", ["ريم"] = "Reem", ["هالة"] = "Hala", ["هاله"] = "Hala", ["عزة"] = "Azza", ["عزه"] = "Azza",
        ["كامل"] = "Kamel", ["مصطفى كامل"] = "Mostafa Kamel",
    };

    private static readonly Dictionary<char, string> Letters = new()
    {
        ['ا'] = "a", ['أ'] = "a", ['إ'] = "e", ['آ'] = "a", ['ب'] = "b", ['ت'] = "t", ['ث'] = "th", ['ج'] = "g",
        ['ح'] = "h", ['خ'] = "kh", ['د'] = "d", ['ذ'] = "z", ['ر'] = "r", ['ز'] = "z", ['س'] = "s", ['ش'] = "sh",
        ['ص'] = "s", ['ض'] = "d", ['ط'] = "t", ['ظ'] = "z", ['ع'] = "a", ['غ'] = "gh", ['ف'] = "f", ['ق'] = "k",
        ['ك'] = "k", ['ل'] = "l", ['م'] = "m", ['ن'] = "n", ['ه'] = "h", ['ة'] = "a", ['و'] = "o", ['ي'] = "y",
        ['ى'] = "a", ['ئ'] = "e", ['ؤ'] = "o", ['ء'] = "",
    };

    public static string Suggest(string arabicName)
    {
        var words = arabicName.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        var result = new List<string>();
        for (var i = 0; i < words.Length; i++)
        {
            // "عبد الله" is one name written as two words.
            if (words[i] == "عبد" && i + 1 < words.Length && Lookup($"عبد {words[i + 1]}") is { } compound)
            {
                result.Add(compound);
                i++;
                continue;
            }

            result.Add(Lookup(words[i]) ?? Spell(words[i]));
        }

        return string.Join(' ', result);
    }

    private static string? Lookup(string word)
    {
        if (CommonNames.TryGetValue(word, out var direct))
            return direct;
        return CommonNames.TryGetValue(SearchNormalizer.Normalize(word), out var normalized) ? normalized : null;
    }

    private static string Spell(string word)
    {
        var prefix = word.StartsWith("ال") && word.Length > 3 ? "El-" : string.Empty;
        var core = prefix.Length > 0 ? word[2..] : word;
        var builder = new StringBuilder();
        foreach (var c in core)
            builder.Append(Letters.TryGetValue(c, out var latin) ? latin : string.Empty);

        var spelled = builder.ToString();
        return spelled.Length == 0 ? word : prefix + char.ToUpperInvariant(spelled[0]) + spelled[1..];
    }
}
