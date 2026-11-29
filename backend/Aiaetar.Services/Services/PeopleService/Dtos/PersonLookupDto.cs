namespace Aiaetar.Services.Services.PeopleService.Dtos;

// Exact match by ID document, e.g. while registering a trainee: an existing person is linked, not duplicated.
public class PersonLookupDto
{
    public string IdDocumentType { get; set; } = string.Empty;
    public string IdNumber { get; set; } = string.Empty;
}
