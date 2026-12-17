using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// A message sent through the public contact form. No account and no reply thread: it is a message to the institute,
// read by whoever holds settings.manage.
public class ContactMessage
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    [MaxLength(120)]
    public required string Name { get; set; }

    // Stored in lower case: the same address twice is the same sender.
    [MaxLength(200)]
    public required string Email { get; set; }

    [MaxLength(40)]
    public required string Phone { get; set; }

    [MaxLength(4000)]
    public required string Message { get; set; }

    public ContactMessageStatus Status { get; set; } = ContactMessageStatus.New;

    public DateTime? HandledAt { get; set; }
    public Guid? HandledByUserId { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
