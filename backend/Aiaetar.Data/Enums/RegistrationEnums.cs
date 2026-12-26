using System.Text.Json.Serialization;

namespace Aiaetar.Data.Enums;

public enum RegistrationStatus
{
    New,
    Contacted,
    Accepted,
    Declined
}

// Stored inside the page's JSON, by name, so reordering this list never changes a saved question.
[JsonConverter(typeof(JsonStringEnumConverter<RegistrationQuestionType>))]
public enum RegistrationQuestionType
{
    Text,
    LongText,
    Choice,
    Number,
    Date
}
