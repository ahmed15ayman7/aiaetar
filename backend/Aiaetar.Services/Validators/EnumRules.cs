namespace Aiaetar.Services.Validators;

public static class EnumRules
{
    public static bool IsDefined<TEnum>(string? value) where TEnum : struct, Enum =>
        value is not null && Enum.TryParse<TEnum>(value, ignoreCase: true, out var parsed) && Enum.IsDefined(parsed);

    public static bool IsNullOrDefined<TEnum>(string? value) where TEnum : struct, Enum =>
        value is null || IsDefined<TEnum>(value);
}
