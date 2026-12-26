namespace Aiaetar.Services.Services.ContactMessageService.Dtos;

// The public form. Website is the hidden field a real visitor never fills.
public class CreateContactMessageDto
{
    public string? Name { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Message { get; set; }
    public string? Website { get; set; }
}

public class ContactMessageQueryDto
{
    // New or Handled; anything else is ignored rather than refused.
    public string? Status { get; set; }
    public string? Search { get; set; }

    // Only the diploma registrations among the messages.
    public bool Registrations { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}

// The registrations with the filters on screen; exporting asks for a fresh 2FA code (scope: step-up).
public class ExportRegistrationsDto
{
    public string? Status { get; set; }
    public string? Search { get; set; }
    public string TwoFactorCode { get; set; } = string.Empty;
}

// One row in the staff list: the message itself is the detail view.
public class ContactMessageProfileDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Excerpt { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}

public class ContactMessageDetailsDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime? HandledAt { get; set; }
    public Guid? HandledByUserId { get; set; }
}
