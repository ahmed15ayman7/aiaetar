namespace Aiaetar.Data.Enums;

// Who asks a question in the assistant's knowledge base.
public enum AssistantAudience
{
    Visitor,
    Trainee,
    Facility,
    Verifier,
    Staff,
}

// Where the assistant takes its answer from: the stored text, a limited read of the system, or a person.
public enum AssistantAnswerSource
{
    Static,
    Live,
    Handoff,
}

// Only a published entry is used by the assistant; a draft waits for someone to review its wording.
public enum KnowledgeStatus
{
    Draft,
    Published,
}
