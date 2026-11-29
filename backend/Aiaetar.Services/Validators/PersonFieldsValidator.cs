using FluentValidation;
using Microsoft.Extensions.Localization;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.PeopleService.Dtos;
using Aiaetar.Services.Services.PeopleService.Rules;

namespace Aiaetar.Services.Validators;

// Shared by create and update. Trainees need the full set the scope lists: name in both languages, ID, mobile, email.
public abstract class PersonFieldsValidator<T> : AbstractValidator<T>
    where T : PersonFieldsDto
{
    protected PersonFieldsValidator(IStringLocalizer<SharedResource> localizer, TimeProvider timeProvider)
    {
        RuleFor(x => x.FullName)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200])
            .Matches(@"^[A-Za-z][A-Za-z .'\-]*$").WithMessage(localizer["Validation.LatinName"]);

        // Separate rules: a When() applies to every validator before it in the same chain.
        RuleFor(x => x.FullNameAr)
            .NotEmpty().WithMessage(localizer["Validation.Required"]).When(IsTrainee);
        RuleFor(x => x.FullNameAr)
            .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200])
            .Matches(@"^[؀-ۿ ]+$").WithMessage(localizer["Validation.ArabicName"])
            .When(x => !string.IsNullOrWhiteSpace(x.FullNameAr));

        RuleFor(x => x.IdDocumentType)
            .Must(v => Enum.TryParse<IdDocumentType>(v, true, out _)).WithMessage(localizer["Validation.UnknownIdDocumentType"]);

        RuleFor(x => x.IdNumber)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(40).WithMessage(localizer["Validation.MaxLength", 40]);

        RuleFor(x => x.IdNumber)
            .Must(v => EgyptianNationalId.IsValid(PersonalDataRules.NormalizeIdNumber(IdDocumentType.NationalId, v)))
            .WithMessage(localizer["Validation.InvalidNationalId"])
            .When(x => Is(x, IdDocumentType.NationalId) && !string.IsNullOrEmpty(x.IdNumber));

        RuleFor(x => x.IdNumber)
            .Must(v => PersonalDataRules.IsValidPassport(PersonalDataRules.NormalizeIdNumber(IdDocumentType.Passport, v)))
            .WithMessage(localizer["Validation.InvalidPassport"])
            .When(x => Is(x, IdDocumentType.Passport) && !string.IsNullOrEmpty(x.IdNumber));

        RuleFor(x => x.Nationality)
            .Matches("^[A-Za-z]{2}$").WithMessage(localizer["Validation.InvalidNationality"]);

        RuleFor(x => x.Nationality)
            .Must(v => string.Equals(v, "EG", StringComparison.OrdinalIgnoreCase))
            .WithMessage(localizer["Validation.NationalIdRequiresEgypt"])
            .When(x => Is(x, IdDocumentType.NationalId));

        RuleFor(x => x.Gender)
            .Must(v => Enum.TryParse<Gender>(v, true, out _)).WithMessage(localizer["Validation.UnknownGender"])
            .When(x => x.Gender is not null);

        RuleFor(x => x.BirthDate)
            .Must(d => d >= new DateOnly(1900, 1, 1) && d <= DateOnly.FromDateTime(timeProvider.GetUtcNow().UtcDateTime))
            .WithMessage(localizer["Validation.InvalidBirthDate"])
            .When(x => x.BirthDate is not null);

        RuleFor(x => x.Phone)
            .NotEmpty().WithMessage(localizer["Validation.Required"]).When(IsTrainee);
        RuleFor(x => x.Phone)
            .Must(v => PersonalDataRules.NormalizePhone(v) is not null).WithMessage(localizer["Validation.InvalidPhone"])
            .When(x => !string.IsNullOrWhiteSpace(x.Phone));

        RuleFor(x => x.Email)
            .NotEmpty().WithMessage(localizer["Validation.Required"]).When(IsTrainee);
        RuleFor(x => x.Email)
            .EmailAddress().WithMessage(localizer["Validation.InvalidEmail"])
            .MaximumLength(256).WithMessage(localizer["Validation.MaxLength", 256])
            .When(x => !string.IsNullOrWhiteSpace(x.Email));

        RuleFor(x => x.Roles)
            .NotEmpty().WithMessage(localizer["Validation.PersonRoleRequired"])
            .Must(roles => roles.Select(r => r.Role.ToLowerInvariant()).Distinct().Count() == roles.Count)
            .WithMessage(localizer["Validation.DuplicatePersonRole"]);

        RuleForEach(x => x.Roles).ChildRules(role =>
        {
            role.RuleFor(r => r.Role)
                .Must(v => Enum.TryParse<PersonRoleType>(v, true, out _)).WithMessage(localizer["Validation.UnknownPersonRole"]);
            role.RuleFor(r => r.Specialty).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
            role.RuleFor(r => r.SpecialtyAr).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
            role.RuleFor(r => r.Bio).MaximumLength(2000).WithMessage(localizer["Validation.MaxLength", 2000]);
            role.RuleFor(r => r.BioAr).MaximumLength(2000).WithMessage(localizer["Validation.MaxLength", 2000]);
        });
    }

    private static bool IsTrainee(T dto) =>
        dto.Roles.Any(r => string.Equals(r.Role, nameof(PersonRoleType.Trainee), StringComparison.OrdinalIgnoreCase));

    private static bool Is(T dto, IdDocumentType type) =>
        Enum.TryParse<IdDocumentType>(dto.IdDocumentType, true, out var parsed) && parsed == type;
}

public class CreatePersonDtoValidator(IStringLocalizer<SharedResource> localizer, TimeProvider timeProvider)
    : PersonFieldsValidator<CreatePersonDto>(localizer, timeProvider);

public class UpdatePersonDtoValidator(IStringLocalizer<SharedResource> localizer, TimeProvider timeProvider)
    : PersonFieldsValidator<UpdatePersonDto>(localizer, timeProvider);
