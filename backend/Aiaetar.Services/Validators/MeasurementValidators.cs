using FluentValidation;

using Microsoft.Extensions.Localization;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AssessmentService;
using Aiaetar.Services.Services.AssessmentService.Dtos;

namespace Aiaetar.Services.Validators;

public class AnswerQuestionsDtoValidator : AbstractValidator<AnswerQuestionsDto>
{
    public AnswerQuestionsDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Answers).NotEmpty().WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.Answers).Must(answers => answers is null || answers.Select(a => a.Position).Distinct().Count() == answers.Count).WithMessage(localizer["Validation.UnknownOption"]);
        RuleForEach(x => x.Answers).ChildRules(answer =>
        {
            answer.RuleFor(x => x.Position).InclusiveBetween(1, MeasurementCatalog.Questions.Count);
            answer.RuleFor(x => x.Result!).IsEnumName(typeof(ItemResult), caseSensitive: false).When(x => x.Result is not null).WithMessage(localizer["Validation.UnknownOption"]);
            answer.RuleFor(x => x.EvidenceReference).MaximumLength(200);
            // The form's key: "met and verified" means evidence was shown, never a statement.
            answer.RuleFor(x => x.EvidenceReference).NotEmpty().WithMessage(localizer["Measurements.EvidenceRequired"])
                .When(x => x.EvidenceFileId is null && Enum.TryParse<ItemResult>(x.Result, ignoreCase: true, out var result) && result == ItemResult.Met);
            answer.RuleFor(x => x.Note).MaximumLength(1000);
            answer.RuleFor(x => x.Responsible).MaximumLength(200);
        });
    }
}

public class SignedCopyDtoValidator : AbstractValidator<SignedCopyDto>
{
    public SignedCopyDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Party).Must(p => Enum.TryParse<AssessmentCatalog.Party>(p, ignoreCase: true, out var party)
                && party is (AssessmentCatalog.Party.Owner or AssessmentCatalog.Party.Operator or AssessmentCatalog.Party.Facilities))
            .WithMessage(localizer["Validation.UnknownOption"]);
        RuleFor(x => x.FileId).NotEmpty().WithMessage(localizer["Validation.Required"]);
    }
}
