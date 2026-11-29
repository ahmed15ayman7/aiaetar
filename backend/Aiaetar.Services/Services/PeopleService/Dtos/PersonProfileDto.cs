namespace Aiaetar.Services.Services.PeopleService.Dtos;

// List row. National ID and phone are always masked here; revealing them is its own audited request.
public class PersonProfileDto
{
    public Guid Id { get; set; }
    public required string FullName { get; set; }
    public required string IdDocumentType { get; set; }
    public required string IdNumberMasked { get; set; }
    public required string Nationality { get; set; }
    public string? PhoneMasked { get; set; }
    public string? Email { get; set; }
    public required IReadOnlyList<string> Roles { get; set; }
    public bool IsComplete { get; set; }
}
