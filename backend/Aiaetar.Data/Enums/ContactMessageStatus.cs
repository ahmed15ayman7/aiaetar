namespace Aiaetar.Data.Enums;

// New until a staff member has read it and marked it handled. There is no other state: a message is either waiting
// for someone or it has been dealt with.
public enum ContactMessageStatus
{
    New,
    Handled
}
