using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Aiaetar.Data.Security;

// Encrypts on write and decrypts on read, so entities hold plaintext and the database never does.
// An encrypted column can't be filtered or sorted: query its HMAC hash column instead.
public sealed class EncryptedStringConverter(IFieldEncryptor encryptor)
    : ValueConverter<string, string>(v => encryptor.Encrypt(v), v => encryptor.Decrypt(v));
