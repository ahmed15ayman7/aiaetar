using Aiaetar.Data.Enums;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.PeopleService.Rules;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

public class PersonalDataRulesTests
{
    [Theory]
    [InlineData("29506152101238", 1995, 6, 15, Gender.Male)]
    [InlineData("30001010101026", 2000, 1, 1, Gender.Female)]
    public void National_id_gives_birth_date_and_gender(string id, int year, int month, int day, Gender gender)
    {
        EgyptianNationalId.TryParse(id, out var birthDate, out var parsedGender).Should().BeTrue();

        birthDate.Should().Be(new DateOnly(year, month, day));
        parsedGender.Should().Be(gender);
    }

    [Theory]
    [InlineData("12345678901234")] // century digit 1
    [InlineData("29502302101238")] // 30 February
    [InlineData("29506159901238")] // governorate 99
    [InlineData("2950615210123")]  // 13 digits
    [InlineData("2950615210123X")]
    public void Invalid_national_ids_are_rejected(string id) => EgyptianNationalId.IsValid(id).Should().BeFalse();

    [Theory]
    [InlineData("0100 555 4433", "+201005554433")]
    [InlineData("+20 100 555 4433", "+201005554433")]
    [InlineData("00971501234567", "+971501234567")]
    [InlineData("+966-50-123-4567", "+966501234567")]
    [InlineData("12345", null)]
    [InlineData("5551234", null)]
    public void Phones_normalize_to_e164(string input, string? expected) =>
        PersonalDataRules.NormalizePhone(input).Should().Be(expected);

    [Fact]
    public void Formatting_does_not_change_the_normalized_id() =>
        PersonalDataRules.NormalizeIdNumber(IdDocumentType.NationalId, "2950 6152-101 238")
            .Should().Be(PersonalDataRules.NormalizeIdNumber(IdDocumentType.NationalId, "29506152101238"));

    [Fact]
    public void Masks_keep_only_the_ends()
    {
        PersonalDataRules.MaskIdNumber("29506152101238").Should().Be("2950••••••••38");
        PersonalDataRules.MaskPhone("+201005554433").Should().Be("+2010•••••433");
    }

    [Theory]
    [InlineData("أحمد", "احمد")]
    [InlineData("فاطمة", "فاطمه")]
    [InlineData("مُصْطَفَى", "مصطفي")]
    [InlineData("  Mohamed   ALI ", "mohamed ali")]
    [InlineData("إبراهيم", "ابراهيم")]
    public void Search_normalization_ignores_hamza_taa_marbuta_alef_maqsura_diacritics_and_case(string input, string expected) =>
        SearchNormalizer.Normalize(input).Should().Be(expected);

    [Theory]
    [InlineData("محمد أحمد", "Mohamed Ahmed")]
    [InlineData("عبد الرحمن فاطمة", "Abdelrahman Fatma")]
    public void English_suggestion_uses_common_spellings(string arabic, string english) =>
        ArabicNameTransliterator.Suggest(arabic).Should().Be(english);
}
