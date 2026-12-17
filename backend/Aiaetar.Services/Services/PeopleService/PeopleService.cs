using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Data.Security;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Repository.Specifications.PeopleSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.PeopleService.Dtos;
using Aiaetar.Services.Services.PeopleService.Rules;

namespace Aiaetar.Services.Services.PeopleService;

public class PeopleService(
    IUnitOfWork unitOfWork,
    IFieldEncryptor encryptor,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<PeopleService> logger) : IPeopleService
{
    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<PaginatedResultDto<PersonProfileDto>>> GetAllAsync(PersonQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var spec = new PersonWithSpecs(BuildFilter(query), paging);
        var repo = unitOfWork.Repository<Person, Guid>();

        var people = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);

        return ServiceResult<PaginatedResultDto<PersonProfileDto>>.Ok(new PaginatedResultDto<PersonProfileDto>(
            people.Select(p => p.ToProfileDto()).ToList(),
            paging.PageIndex,
            paging.PageSize,
            total));
    }

    public async Task<ServiceResult<PersonDetailsDto>> GetDetailsAsync(Guid id)
    {
        var person = await LoadAsync(id);
        return person is null ? PersonNotFound<PersonDetailsDto>(id) : ServiceResult<PersonDetailsDto>.Ok(person.ToDetailsDto());
    }

    public async Task<ServiceResult<PersonDetailsDto>> LookupAsync(PersonLookupDto lookup)
    {
        var type = Enum.Parse<IdDocumentType>(lookup.IdDocumentType, ignoreCase: true);
        var person = await FindByIdDocumentAsync(type, lookup.IdNumber);
        if (person is null || person.DeletedAt is not null)
        {
            logger.LogInformation("No person found for the looked-up {IdDocumentType}", type);
            return ServiceResult<PersonDetailsDto>.NotFound(localizer["People.NotFound"], "People.NotFound");
        }

        return ServiceResult<PersonDetailsDto>.Ok(person.ToDetailsDto());
    }

    public async Task<ServiceResult<PersonDetailsDto>> CreateAsync(Guid callerId, CreatePersonDto dto)
    {
        logger.LogInformation("User {CallerId} registering a person", callerId);
        var type = Enum.Parse<IdDocumentType>(dto.IdDocumentType, ignoreCase: true);
        var idNumber = PersonalDataRules.NormalizeIdNumber(type, dto.IdNumber);

        if (await FindByIdDocumentAsync(type, idNumber) is { } existing)
            return Duplicate(existing);

        var now = Now;
        var person = new Person
        {
            FullName = string.Empty,
            IdNumber = idNumber,
            IdNumberHash = string.Empty,
            Nationality = string.Empty,
            CreatedById = callerId,
            CreatedAt = now,
        };
        Apply(person, dto, type, idNumber, callerId, now);
        person.Roles = dto.Roles.Select(r => NewRole(r, now)).ToList();

        await unitOfWork.Repository<Person, Guid>().AddAsync(person);
        try
        {
            await unitOfWork.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Two registrations of the same ID raced and the unique index stopped the second: same answer as the
            // pre-check. Any other database failure is unexpected and goes to ExceptionMiddleware.
            var winner = await FindByIdDocumentAsync(type, idNumber, untracked: true);
            if (winner is null)
                throw;

            logger.LogWarning("Concurrent registration of the same ID document");
            return Duplicate(winner);
        }

        logger.LogInformation("Person {PersonId} registered with roles {Roles}", person.Id, string.Join(",", person.Roles.Select(r => r.Role)));
        return ServiceResult<PersonDetailsDto>.Created(person.ToDetailsDto(), localizer["People.Created"]);
    }

    public async Task<ServiceResult<PersonDetailsDto>> UpdateAsync(Guid callerId, Guid id, UpdatePersonDto dto)
    {
        logger.LogInformation("User {CallerId} updating person {PersonId}", callerId, id);
        var person = await LoadAsync(id);
        if (person is null)
            return PersonNotFound<PersonDetailsDto>(id);

        var type = Enum.Parse<IdDocumentType>(dto.IdDocumentType, ignoreCase: true);
        var idNumber = PersonalDataRules.NormalizeIdNumber(type, dto.IdNumber);
        if (await FindByIdDocumentAsync(type, idNumber) is { } other && other.Id != id)
            return Duplicate(other);

        var now = Now;
        Apply(person, dto, type, idNumber, callerId, now);
        SyncRoles(person, dto.Roles, now);

        // The person was loaded tracked, so no repo.Update(): it would mark a newly added role — whose Guid key is
        // already set — as Modified instead of Added, and the save would update a row that doesn't exist.
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<PersonDetailsDto>.Ok(person.ToDetailsDto(), localizer["People.Updated"]);
    }

    public async Task<ServiceResult<RevealedPersonDataDto>> RevealAsync(Guid callerId, Guid id)
    {
        var person = await LoadAsync(id);
        if (person is null)
            return PersonNotFound<RevealedPersonDataDto>(id);

        // Scope: every reveal is audited.
        await unitOfWork.Repository<AuditEntry, Guid>().AddAsync(new AuditEntry
        {
            Action = "SensitiveDataRevealed",
            Entity = nameof(Person),
            EntityId = id.ToString(),
            ActorId = callerId,
        });
        await unitOfWork.SaveChangesAsync();
        logger.LogInformation("Sensitive data of person {PersonId} revealed to user {CallerId}", id, callerId);
        return ServiceResult<RevealedPersonDataDto>.Ok(new RevealedPersonDataDto { IdNumber = person.IdNumber, Phone = person.Phone });
    }

    public ServiceResult<NameSuggestionDto> SuggestEnglishName(string arabicName) =>
        ServiceResult<NameSuggestionDto>.Ok(new NameSuggestionDto { Suggestion = ArabicNameTransliterator.Suggest(arabicName) });

    // Shared by create and update: one place decides how input becomes stored fields.
    private void Apply(Person person, PersonFieldsDto dto, IdDocumentType type, string idNumber, Guid callerId, DateTime now)
    {
        person.FullName = dto.FullName.Trim();
        person.FullNameAr = string.IsNullOrWhiteSpace(dto.FullNameAr) ? null : dto.FullNameAr.Trim();
        person.IdDocumentType = type;
        person.IdNumber = idNumber;
        // The hash is what the unique index and the duplicate check are built on, so a person with no ID document gets
        // a random one instead: two recipients without IDs must not collide with each other.
        person.IdNumberHash = string.IsNullOrWhiteSpace(idNumber)
            ? encryptor.Hash($"none:{Guid.NewGuid():N}")
            : encryptor.Hash(PersonalDataRules.IdHashInput(type, idNumber));
        person.Nationality = dto.Nationality.ToUpperInvariant();

        // A national ID carries the birth date and gender; it wins over anything typed.
        if (type == IdDocumentType.NationalId && EgyptianNationalId.TryParse(idNumber, out var birthDate, out var gender))
        {
            person.BirthDate = birthDate;
            person.Gender = gender;
        }
        else
        {
            person.BirthDate = dto.BirthDate;
            person.Gender = dto.Gender is null ? null : Enum.Parse<Gender>(dto.Gender, ignoreCase: true);
        }

        var phone = PersonalDataRules.NormalizePhone(dto.Phone);
        person.Phone = phone;
        person.PhoneHash = phone is null ? null : encryptor.Hash(PersonalDataRules.PhoneHashInput(phone));
        person.Email = string.IsNullOrWhiteSpace(dto.Email) ? null : dto.Email.Trim().ToLowerInvariant();

        person.SearchText = string.Join(' ', new[] { person.FullName, person.FullNameAr, person.Email }
            .Select(SearchNormalizer.Normalize).Where(s => s.Length > 0));
        person.UpdatedById = callerId;
        person.UpdatedAt = now;
    }


    private static void SyncRoles(Person person, List<PersonRoleDto> requested, DateTime now)
    {
        var wanted = requested.ToDictionary(r => Enum.Parse<PersonRoleType>(r.Role, ignoreCase: true));
        foreach (var role in person.Roles.Where(r => !wanted.ContainsKey(r.Role)).ToList())
            person.Roles.Remove(role);

        foreach (var (type, dto) in wanted)
        {
            var role = person.Roles.FirstOrDefault(r => r.Role == type);
            if (role is null)
            {
                person.Roles.Add(NewRole(dto, now));
                continue;
            }

            SetTrainerProfile(role, dto);
            role.UpdatedAt = now;
        }
    }

    private static PersonRole NewRole(PersonRoleDto dto, DateTime now)
    {
        var role = new PersonRole { Role = Enum.Parse<PersonRoleType>(dto.Role, ignoreCase: true), CreatedAt = now, UpdatedAt = now };
        SetTrainerProfile(role, dto);
        return role;
    }

    private static void SetTrainerProfile(PersonRole role, PersonRoleDto dto)
    {
        var trainer = role.Role == PersonRoleType.Trainer;
        role.Specialty = trainer ? dto.Specialty?.Trim() : null;
        role.SpecialtyAr = trainer ? dto.SpecialtyAr?.Trim() : null;
        role.Bio = trainer ? dto.Bio?.Trim() : null;
        role.BioAr = trainer ? dto.BioAr?.Trim() : null;
    }

    private PersonListFilter BuildFilter(PersonQueryDto query)
    {
        var term = query.Search?.Trim();
        var idHashes = new List<string>();
        string? phoneHash = null;
        if (!string.IsNullOrEmpty(term) && term.Any(char.IsAsciiDigit))
        {
            var national = PersonalDataRules.NormalizeIdNumber(IdDocumentType.NationalId, term);
            if (national.Length == 14)
                idHashes.Add(encryptor.Hash(PersonalDataRules.IdHashInput(IdDocumentType.NationalId, national)));

            var passport = PersonalDataRules.NormalizeIdNumber(IdDocumentType.Passport, term);
            if (PersonalDataRules.IsValidPassport(passport))
                idHashes.Add(encryptor.Hash(PersonalDataRules.IdHashInput(IdDocumentType.Passport, passport)));

            if (PersonalDataRules.NormalizePhone(term) is { } phone)
                phoneHash = encryptor.Hash(PersonalDataRules.PhoneHashInput(phone));
        }

        var normalized = SearchNormalizer.Normalize(term);
        return new PersonListFilter(
            normalized.Length == 0 ? null : normalized,
            idHashes,
            phoneHash,
            query.Role is null ? null : Enum.Parse<PersonRoleType>(query.Role, ignoreCase: true),
            query.Nationality?.ToUpperInvariant(),
            query.Gender is null ? null : Enum.Parse<Gender>(query.Gender, ignoreCase: true),
            query.IncompleteOnly);
    }

    private async Task<Person?> FindByIdDocumentAsync(IdDocumentType type, string idNumber, bool untracked = false)
    {
        var hash = encryptor.Hash(PersonalDataRules.IdHashInput(type, PersonalDataRules.NormalizeIdNumber(type, idNumber)));
        var repo = unitOfWork.Repository<Person, Guid>();
        return untracked
            ? (await repo.ListAllWithSpecAsync(PersonWithSpecs.ByIdNumberHash(hash))).FirstOrDefault()
            : await repo.GetByIdWithSpecAsync(PersonWithSpecs.ByIdNumberHash(hash));
    }

    private Task<Person?> LoadAsync(Guid id) => unitOfWork.Repository<Person, Guid>().GetByIdWithSpecAsync(new PersonWithSpecs(id));

    private ServiceResult<PersonDetailsDto> Duplicate(Person existing)
    {
        logger.LogWarning("ID document already registered to person {PersonId}", existing.Id);
        var result = ServiceResult<PersonDetailsDto>.Conflict(localizer["People.DuplicateIdNumber"], "People.DuplicateIdNumber");
        result.Data = existing.ToDetailsDto();
        return result;
    }

    private ServiceResult<T> PersonNotFound<T>(Guid id)
    {
        logger.LogWarning("Person {PersonId} not found", id);
        return ServiceResult<T>.NotFound(localizer["People.NotFound"], "People.NotFound");
    }

    // Documents and staff accounts point at a person without a database key, so they are checked here; the rest
    // (certificates, enrollments, cohorts, bulk rows) are refused by their Restrict keys.
    public async Task<ServiceResult> DeleteAsync(Guid id)
    {
        var person = await unitOfWork.Repository<Person, Guid>().GetByIdAsync(id);
        if (person is not null
            && (await unitOfWork.Repository<Document, Guid>().CountWithSpecAsync(new DocumentsHeldBySpec(id)) > 0
                || await unitOfWork.Repository<User, Guid>().CountWithSpecAsync(new UsersOfPersonSpec(id)) > 0))
            return RecordDeletion.InUse(localizer);
        return await unitOfWork.DeleteAsync(person, "People.NotFound", localizer);
    }
}
