namespace Aiaetar.Data.Security;

// Marks a string property as stored encrypted. AiaetarDbContext applies EncryptedStringConverter to every
// property carrying it, so a new personal-data column only needs the attribute (and a hash column if it is searched).
[AttributeUsage(AttributeTargets.Property)]
public sealed class EncryptedAttribute : Attribute;
