namespace Aiaetar.Services.Services.PeopleService.Dtos;

public class PersonDetailsDto
{
    public Guid Id { get; set; }

    // Resolved to the request language for display.
    public required string DisplayName { get; set; }

    // Both raw names, because this is also the edit screen's source (same as UserDetailsDto).
    public required string FullName { get; set; }
    public string? FullNameAr { get; set; }

    public required string IdDocumentType { get; set; }
    public required string IdNumberMasked { get; set; }
    public required string Nationality { get; set; }
    public string? Gender { get; set; }
    public DateOnly? BirthDate { get; set; }
    public string? PhoneMasked { get; set; }
    public string? Email { get; set; }
    public bool IsComplete { get; set; }
    public required IReadOnlyList<PersonRoleDetailsDto> Roles { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class PersonRoleDetailsDto
{
    public required string Role { get; set; }
    public string? Specialty { get; set; }
    public string? SpecialtyAr { get; set; }
    public string? Bio { get; set; }
    public string? BioAr { get; set; }
}
