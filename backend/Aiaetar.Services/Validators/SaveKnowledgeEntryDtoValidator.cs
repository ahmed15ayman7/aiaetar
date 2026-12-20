using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AssistantService;
using Aiaetar.Services.Services.AssistantService.Dtos;

namespace Aiaetar.Services.Validators;

// A draft may be half written; a published entry is what the assistant says, so it needs both languages.
public class SaveKnowledgeEntryDtoValidator : AbstractValidator<SaveKnowledgeEntryDto>
{
    public SaveKnowledgeEntryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Audience).IsInEnum().WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.Source).IsInEnum().WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.Status).IsInEnum().WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.Tool).NotEmpty().WithMessage(localizer["Validation.Required"])
            .Must(t => AssistantTools.All.Contains(t!)).WithMessage(localizer["Validation.UnknownValue"])
            .When(x => x.Source == AssistantAnswerSource.Live);
        RuleFor(x => x.QuestionAr).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(300).WithMessage(localizer["Validation.MaxLength", 300]);
        RuleFor(x => x.QuestionEn).MaximumLength(300).WithMessage(localizer["Validation.MaxLength", 300]);
        RuleFor(x => x.Variants).MaximumLength(2000).WithMessage(localizer["Validation.MaxLength", 2000]);
        RuleFor(x => x.AnswerAr).MaximumLength(2000).WithMessage(localizer["Validation.MaxLength", 2000]);
        RuleFor(x => x.AnswerEn).MaximumLength(2000).WithMessage(localizer["Validation.MaxLength", 2000]);
        RuleFor(x => x.Permission).Must(p => Permissions.Exists(p!)).WithMessage(localizer["Validation.UnknownValue"])
            .When(x => !string.IsNullOrWhiteSpace(x.Permission));

        When(x => x.Status == KnowledgeStatus.Published, () =>
        {
            RuleFor(x => x.QuestionEn).NotEmpty().WithMessage(localizer["Knowledge.BothLanguages"]);
            RuleFor(x => x.AnswerAr).NotEmpty().WithMessage(localizer["Knowledge.BothLanguages"]);
            RuleFor(x => x.AnswerEn).NotEmpty().WithMessage(localizer["Knowledge.BothLanguages"]);
        });
    }
}
