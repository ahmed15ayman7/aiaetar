using FluentValidation;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.RegistrationService.Dtos;

using Microsoft.Extensions.Localization;

namespace Aiaetar.Services.Validators;

// The three fixed fields. The page's own questions are checked by the service, which knows them; a filled hidden
// field is answered as success there too.
public class CreateRegistrationDtoValidator : AbstractValidator<CreateRegistrationDto>
{
    public CreateRegistrationDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(120).WithMessage(localizer["Validation.MaxLength", 120]);
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200])
            .EmailAddress().WithMessage(localizer["Validation.InvalidEmail"]);
        RuleFor(x => x.Phone)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(40).WithMessage(localizer["Validation.MaxLength", 40]);
        RuleFor(x => x.Answers).NotNull().WithMessage(localizer["Validation.Required"]);
    }
}

public class UpdateRegistrationPageDtoValidator : AbstractValidator<UpdateRegistrationPageDto>
{
    public const int MaxQuestions = 20;

    public UpdateRegistrationPageDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Slug)
            .NotEmpty().WithMessage(localizer["Validation.Required"])
            .MaximumLength(60).WithMessage(localizer["Validation.MaxLength", 60])
            .Matches("^\\s*[A-Za-z0-9]+(-[A-Za-z0-9]+)*\\s*$").WithMessage(localizer["Validation.Slug"]);
        RuleFor(x => x.FeeTextAr).MaximumLength(80).WithMessage(localizer["Validation.MaxLength", 80]);
        RuleFor(x => x.FeeText).MaximumLength(80).WithMessage(localizer["Validation.MaxLength", 80]);
        RuleFor(x => x.ReceivesAr).MaximumLength(2000).WithMessage(localizer["Validation.MaxLength", 2000]);
        RuleFor(x => x.Receives).MaximumLength(2000).WithMessage(localizer["Validation.MaxLength", 2000]);
        RuleFor(x => x.Questions).NotNull().WithMessage(localizer["Validation.Required"])
            .Must(q => q is null || q.Count <= MaxQuestions).WithMessage(localizer["Validation.BulkLimit", MaxQuestions]);
        RuleForEach(x => x.Questions).ChildRules(q =>
        {
            q.RuleFor(x => x.LabelAr).NotEmpty().WithMessage(localizer["Validation.Required"])
                .MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
            q.RuleFor(x => x.Label).MaximumLength(200).WithMessage(localizer["Validation.MaxLength", 200]);
            q.RuleFor(x => x.Type).Must(t => Enum.GetNames<RegistrationQuestionType>().Contains(t, StringComparer.OrdinalIgnoreCase))
                .WithMessage(localizer["Validation.UnknownValue"]);
            q.RuleFor(x => x.Options)
                .Must((x, o) => !nameof(RegistrationQuestionType.Choice).Equals(x.Type, StringComparison.OrdinalIgnoreCase)
                    || o is not null && o.Any(v => !string.IsNullOrWhiteSpace(v)))
                .WithMessage(localizer["Validation.ChoiceOptions"])
                .Must(o => o is null || o.Count <= 50 && o.All(v => v is { Length: <= 200 }))
                .WithMessage(localizer["Validation.ChoiceOptions"]);
        });
    }
}

public class UpdateRegistrationStatusDtoValidator : AbstractValidator<UpdateRegistrationStatusDto>
{
    public UpdateRegistrationStatusDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Status).Must(s => Enum.GetNames<RegistrationStatus>().Contains(s, StringComparer.OrdinalIgnoreCase))
            .WithMessage(localizer["Validation.UnknownValue"]);
    }
}
