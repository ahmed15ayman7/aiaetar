using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Services.AssistantService.Dtos;

public class KnowledgeEntryDto
{
    public Guid Id { get; set; }
    public required string Audience { get; set; }
    public required string Source { get; set; }
    public string? Tool { get; set; }
    public required string QuestionAr { get; set; }
    public string? QuestionEn { get; set; }
    public string? Variants { get; set; }
    public string? AnswerAr { get; set; }
    public string? AnswerEn { get; set; }
    public string? Permission { get; set; }
    public required string Status { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class KnowledgeQueryDto
{
    public AssistantAudience? Audience { get; set; }
    public AssistantAnswerSource? Source { get; set; }
    public KnowledgeStatus? Status { get; set; }
    public string? Search { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}

public class UnansweredQuestionDto
{
    public Guid Id { get; set; }
    public required string Question { get; set; }
    public int Count { get; set; }
    public DateTime FirstAskedAt { get; set; }
    public DateTime LastAskedAt { get; set; }
}

public class SaveKnowledgeEntryDto
{
    public AssistantAudience Audience { get; set; }
    public AssistantAnswerSource Source { get; set; }
    public string? Tool { get; set; }
    public string QuestionAr { get; set; } = string.Empty;
    public string? QuestionEn { get; set; }
    public string? Variants { get; set; }
    public string? AnswerAr { get; set; }
    public string? AnswerEn { get; set; }
    public string? Permission { get; set; }
    public KnowledgeStatus Status { get; set; }
}

// One turn of the visitor's conversation, as the widget keeps it. The server holds no conversation of its own.
public class ChatMessageDto
{
    public string Role { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
}

public class ChatRequestDto
{
    public List<ChatMessageDto> Messages { get; set; } = [];
}

public class ChatReplyDto
{
    public required string Reply { get; set; }
}
