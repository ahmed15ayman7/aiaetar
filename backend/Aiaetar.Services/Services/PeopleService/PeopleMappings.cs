using Aiaetar.Data.Entities;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.PeopleService.Dtos;
using Aiaetar.Services.Services.PeopleService.Rules;

namespace Aiaetar.Services.Services.PeopleService;

public static class PeopleMappings
{
    public static bool IsComplete(this Person person) =>
        !string.IsNullOrWhiteSpace(person.FullNameAr) && person.Email is not null && person.PhoneHash is not null;

    public static PersonProfileDto ToProfileDto(this Person person) => new()
    {
        Id = person.Id,
        FullName = LocalizedText.Pick(person.FullName, person.FullNameAr),
        IdDocumentType = person.IdDocumentType.ToString(),
        IdNumberMasked = PersonalDataRules.MaskIdNumber(person.IdNumber),
        Nationality = person.Nationality,
        PhoneMasked = person.Phone is null ? null : PersonalDataRules.MaskPhone(person.Phone),
        Email = person.Email,
        Roles = person.Roles.Select(r => r.Role.ToString()).Order().ToList(),
        IsComplete = person.IsComplete(),
    };

    public static PersonDetailsDto ToDetailsDto(this Person person) => new()
    {
        Id = person.Id,
        DisplayName = LocalizedText.Pick(person.FullName, person.FullNameAr),
        FullName = person.FullName,
        FullNameAr = person.FullNameAr,
        IdDocumentType = person.IdDocumentType.ToString(),
        IdNumberMasked = PersonalDataRules.MaskIdNumber(person.IdNumber),
        Nationality = person.Nationality,
        Gender = person.Gender?.ToString(),
        BirthDate = person.BirthDate,
        PhoneMasked = person.Phone is null ? null : PersonalDataRules.MaskPhone(person.Phone),
        Email = person.Email,
        IsComplete = person.IsComplete(),
        Roles = person.Roles.OrderBy(r => r.Role).Select(r => new PersonRoleDetailsDto
        {
            Role = r.Role.ToString(),
            Specialty = r.Specialty,
            SpecialtyAr = r.SpecialtyAr,
            Bio = r.Bio,
            BioAr = r.BioAr,
        }).ToList(),
        CreatedAt = person.CreatedAt,
        UpdatedAt = person.UpdatedAt,
    };
}
