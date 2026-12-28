namespace Aiaetar.Data.Enums;

public enum ManualStatus
{
    Reading,
    Ready,
    Failed,
}

public enum ManualFailure
{
    // The PDF asks for a password.
    Protected,
    Damaged,
    TooManyPages,
    // Not one page had text that could be read.
    NoText,
    // The language model did not answer after several tries.
    Unavailable,
}
