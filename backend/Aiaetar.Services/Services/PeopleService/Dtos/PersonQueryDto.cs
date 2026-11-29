namespace Aiaetar.Services.Services.PeopleService.Dtos;

public class PersonQueryDto
{
    // Names in either language and email by substring; national ID, passport and phone by exact match.
    public string? Search { get; set; }
    public string? Role { get; set; }
    public string? Nationality { get; set; }
    public string? Gender { get; set; }

    // "بيانات ناقصة": missing the Arabic name, email or phone.
    public bool IncompleteOnly { get; set; }

    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}
