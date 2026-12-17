using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.PeopleService.Dtos;

namespace Aiaetar.Services.Services.PeopleService;

public interface IPeopleService
{
    Task<ServiceResult<PaginatedResultDto<PersonProfileDto>>> GetAllAsync(PersonQueryDto query);
    Task<ServiceResult<PersonDetailsDto>> GetDetailsAsync(Guid id);
    Task<ServiceResult<PersonDetailsDto>> LookupAsync(PersonLookupDto lookup);

    // A duplicate ID document answers 409 with the existing person in Data, so the caller links to it.
    Task<ServiceResult<PersonDetailsDto>> CreateAsync(Guid callerId, CreatePersonDto dto);
    Task<ServiceResult<PersonDetailsDto>> UpdateAsync(Guid callerId, Guid id, UpdatePersonDto dto);

    Task<ServiceResult<RevealedPersonDataDto>> RevealAsync(Guid callerId, Guid id);
    ServiceResult<NameSuggestionDto> SuggestEnglishName(string arabicName);
    Task<ServiceResult> DeleteAsync(Guid id);
}
