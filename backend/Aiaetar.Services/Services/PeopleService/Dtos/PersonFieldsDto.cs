namespace Aiaetar.Services.Services.PeopleService.Dtos;

// The fields a person is created and edited with; Create and Update share them.
public abstract class PersonFieldsDto
{
    public string FullName { get; set; } = string.Empty;
    public string? FullNameAr { get; set; }

    // "NationalId" or "Passport".
    public string IdDocumentType { get; set; } = string.Empty;
    public string IdNumber { get; set; } = string.Empty;

    // ISO 3166-1 alpha-2, e.g. "EG".
    public string Nationality { get; set; } = string.Empty;

    // Filled from a national ID; needed only for passports.
    public string? Gender { get; set; }
    public DateOnly? BirthDate { get; set; }

    public string? Phone { get; set; }
    public string? Email { get; set; }
    public List<PersonRoleDto> Roles { get; set; } = [];
}
