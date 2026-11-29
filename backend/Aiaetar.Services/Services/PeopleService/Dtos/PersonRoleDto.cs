namespace Aiaetar.Services.Services.PeopleService.Dtos;

// In requests. Specialty and bio are the trainer profile and are ignored for other roles.
public class PersonRoleDto
{
    public string Role { get; set; } = string.Empty;
    public string? Specialty { get; set; }
    public string? SpecialtyAr { get; set; }
    public string? Bio { get; set; }
    public string? BioAr { get; set; }
}
