using FluentValidation;

using Microsoft.Extensions.Localization;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AssessmentService;
using Aiaetar.Services.Services.AssessmentService.Dtos;

namespace Aiaetar.Services.Validators;

public class CreateAssessmentDtoValidator : AbstractValidator<CreateAssessmentDto>
{
    public CreateAssessmentDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.FacilityId).NotEmpty().WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.Type).IsEnumName(typeof(AssessmentType), caseSensitive: false).WithMessage(localizer["Validation.UnknownOption"]);
        RuleFor(x => x.Stage).IsEnumName(typeof(ProjectStage), caseSensitive: false).WithMessage(localizer["Validation.UnknownOption"]);
        RuleFor(x => x.AuditDate).NotEmpty().WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.LeadAuditor).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(200);
    }
}

public class UpdateAssessmentDtoValidator : AbstractValidator<UpdateAssessmentDto>
{
    public UpdateAssessmentDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Type!).IsEnumName(typeof(AssessmentType), caseSensitive: false).When(x => x.Type is not null).WithMessage(localizer["Validation.UnknownOption"]);
        RuleFor(x => x.Stage!).IsEnumName(typeof(ProjectStage), caseSensitive: false).When(x => x.Stage is not null).WithMessage(localizer["Validation.UnknownOption"]);
        RuleFor(x => x.LeadAuditor!).NotEmpty().When(x => x.LeadAuditor is not null).WithMessage(localizer["Validation.Required"]).MaximumLength(200);
        RuleFor(x => x.Revision).InclusiveBetween(0, 99);
        RuleFor(x => x.Owner).MaximumLength(200);
        RuleFor(x => x.Operator).MaximumLength(200);
        RuleFor(x => x.FacilitiesManager).MaximumLength(200);
        RuleFor(x => x.Conclusion).MaximumLength(4000);
        RuleForEach(x => x.Standards).Must(code => AssessmentCatalog.Standards.Any(s => s.Code == code)).WithMessage(localizer["Validation.UnknownOption"]);

        // An area leaves the scope only with its reason in writing.
        RuleForEach(x => x.ExcludedAreas).ChildRules(area =>
        {
            area.RuleFor(x => x.Key).Must(code => AssessmentCatalog.Areas.Any(a => a.Code == code)).WithMessage(localizer["Validation.UnknownOption"]);
            area.RuleFor(x => x.Value).NotEmpty().WithMessage(localizer["Assessments.AreaReasonRequired"]).MaximumLength(300);
        });
        RuleFor(x => x.Plan).Must(rows => rows is null || rows.Select(r => r.Position).Distinct().Count() == rows.Count).WithMessage(localizer["Validation.UnknownOption"]);
        RuleForEach(x => x.Plan).ChildRules(row =>
        {
            row.RuleFor(x => x.Position).InclusiveBetween(1, AssessmentCatalog.PlanActions.Count);
            row.RuleFor(x => x.Responsible).MaximumLength(200);
        });
    }
}

public class AnswerItemsDtoValidator : AbstractValidator<AnswerItemsDto>
{
    public AnswerItemsDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Items).NotEmpty().WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.Items).Must(items => items is null || items.Select(i => i.Position).Distinct().Count() == items.Count).WithMessage(localizer["Validation.UnknownOption"]);
        RuleForEach(x => x.Items).ChildRules(item =>
        {
            item.RuleFor(x => x.Position).InclusiveBetween(1, AssessmentCatalog.Items.Count);
            item.RuleFor(x => x.Result!).IsEnumName(typeof(ItemResult), caseSensitive: false).When(x => x.Result is not null).WithMessage(localizer["Validation.UnknownOption"]);
            item.RuleFor(x => x.Note).MaximumLength(1000);
        });
    }
}

public class ApproveAssessmentDtoValidator : AbstractValidator<ApproveAssessmentDto>
{
    public ApproveAssessmentDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.TwoFactorCode).NotEmpty().WithMessage(localizer["Validation.Required"]);
    }
}

public class ReturnAssessmentDtoValidator : AbstractValidator<ReturnAssessmentDto>
{
    public ReturnAssessmentDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Reason).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(500);
    }
}

public class CreateFollowUpDtoValidator : AbstractValidator<CreateFollowUpDto>
{
    public CreateFollowUpDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Kind).IsEnumName(typeof(FollowUpKind), caseSensitive: false).WithMessage(localizer["Validation.UnknownOption"]);
        RuleFor(x => x.DueOn).NotEmpty().WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.Note).MaximumLength(500);
    }
}

public class CreateFindingDtoValidator : AbstractValidator<CreateFindingDto>
{
    public CreateFindingDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.FacilityId).NotEmpty().WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.ItemPosition).InclusiveBetween(1, AssessmentCatalog.Items.Count);
        RuleFor(x => x.Class).IsEnumName(typeof(FindingClass), caseSensitive: false).WithMessage(localizer["Validation.UnknownOption"]);
        RuleFor(x => x.Requirement).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(500);
        RuleFor(x => x.Evidence).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(2000);
        RuleFor(x => x.Responsible).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(200);
        RuleFor(x => x.DueOn).NotNull().WithMessage(localizer["Findings.DueRequired"])
            .When(x => Enum.TryParse<FindingClass>(x.Class, ignoreCase: true, out var kind) && kind is (FindingClass.Major or FindingClass.Minor));
    }
}

public class UpdateFindingDtoValidator : AbstractValidator<UpdateFindingDto>
{
    public UpdateFindingDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Requirement).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(500);
        RuleFor(x => x.Evidence).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(2000);
        RuleFor(x => x.Responsible).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(200);
    }
}

public class ResolveFindingDtoValidator : AbstractValidator<ResolveFindingDto>
{
    public ResolveFindingDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Resolution).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(2000);
        RuleFor(x => x.FileId).NotEmpty().WithMessage(localizer["Validation.Required"]);
    }
}

public class VerifyFindingDtoValidator : AbstractValidator<VerifyFindingDto>
{
    public VerifyFindingDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        // Sending a finding back needs the reason, or nobody knows what to fix.
        RuleFor(x => x.Note).NotEmpty().When(x => !x.Effective).WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.Note).MaximumLength(1000);
    }
}
