using FluentValidation;

using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.FacilityService.Dtos;
using Aiaetar.Services.Services.PortalService.Dtos;
using Aiaetar.Services.Services.ProgramService.Dtos;

using Microsoft.Extensions.Localization;

namespace Aiaetar.Services.Validators;

public class CreateFacilityAccountDtoValidator : AbstractValidator<CreateFacilityAccountDto>
{
    public CreateFacilityAccountDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Name).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(200);
        RuleFor(x => x.NameAr).MaximumLength(200);
        RuleFor(x => x.Email).NotEmpty().WithMessage(localizer["Validation.Required"]).EmailAddress().MaximumLength(256);
        RuleFor(x => x.JobTitle).MaximumLength(120);
        RuleFor(x => x.Role).Must(EnumRules.IsDefined<FacilityRole>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.DepartmentId).NotNull().WithMessage(localizer["FacilityAccounts.HeadNeedsDepartment"]).When(x => PortalRules.IsHead(x.Role));
        RuleFor(x => x.PreferredLanguage).Must(UserFieldRules.IsKnownLanguage).WithMessage(localizer["Validation.UnknownValue"]);
    }
}

public class UpdateFacilityAccountDtoValidator : AbstractValidator<UpdateFacilityAccountDto>
{
    public UpdateFacilityAccountDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.JobTitle).MaximumLength(120);
        RuleFor(x => x.Role).Must(EnumRules.IsDefined<FacilityRole>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.DepartmentId).NotNull().WithMessage(localizer["FacilityAccounts.HeadNeedsDepartment"]).When(x => PortalRules.IsHead(x.Role));
    }
}

// All three roles together, so a save never leaves one behind. An empty list would lock the role out of a portal it can
// still sign in to; stopping the account is the way to do that.
public class PortalAccessDtoValidator : AbstractValidator<PortalAccessDto>
{
    public PortalAccessDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Roles).Must(roles => roles.Keys.ToHashSet().SetEquals(PortalSections.Defaults.Keys.Select(r => r.ToString())))
            .WithMessage(localizer["Validation.UnknownValue"]);
        RuleForEach(x => x.Roles).Must(r => PortalRules.AreSections(r.Value)).WithMessage(localizer["FacilityAccounts.SectionsRequired"]);
    }
}

public class SaveUserAccessDtoValidator : AbstractValidator<SaveUserAccessDto>
{
    public SaveUserAccessDtoValidator(IStringLocalizer<SharedResource> localizer) =>
        RuleFor(x => x.Sections).Must(s => s is null || PortalRules.AreSections(s)).WithMessage(localizer["FacilityAccounts.SectionsRequired"]);
}

public class SaveFacilityDepartmentDtoValidator : AbstractValidator<SaveFacilityDepartmentDto>
{
    public SaveFacilityDepartmentDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Name).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(120);
        RuleFor(x => x.NameAr).MaximumLength(120);
    }
}

public class CreateHoldingDtoValidator : AbstractValidator<CreateHoldingDto>
{
    public CreateHoldingDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Name).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(200);
        RuleFor(x => x.NameAr).MaximumLength(200);
    }
}

public class UpdatePortalContactsDtoValidator : AbstractValidator<UpdatePortalContactsDto>
{
    public UpdatePortalContactsDtoValidator()
    {
        RuleFor(x => x.Email).EmailAddress().MaximumLength(256).When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.Phone).MaximumLength(32);
        RuleFor(x => x.Address).MaximumLength(300);
    }
}

public class AssignFindingDtoValidator : AbstractValidator<AssignFindingDto>
{
    public AssignFindingDtoValidator() => RuleFor(x => x.Note).MaximumLength(300);
}

public class PortalResolveFindingDtoValidator : AbstractValidator<PortalResolveFindingDto>
{
    public PortalResolveFindingDtoValidator(IStringLocalizer<SharedResource> localizer) =>
        RuleFor(x => x.Resolution).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(2000);
}

public class SendContractReceiptDtoValidator : AbstractValidator<SendContractReceiptDto>
{
    public SendContractReceiptDtoValidator(IStringLocalizer<SharedResource> localizer) =>
        RuleFor(x => x.Reference).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(64);
}

public class RejectContractReceiptDtoValidator : AbstractValidator<RejectContractReceiptDto>
{
    public RejectContractReceiptDtoValidator(IStringLocalizer<SharedResource> localizer) =>
        RuleFor(x => x.Reason).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(500);
}

public class CreateFacilityRequestDtoValidator : AbstractValidator<CreateFacilityRequestDto>
{
    public CreateFacilityRequestDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Kind).Must(EnumRules.IsDefined<FacilityRequestKind>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.Title).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(200);
        RuleFor(x => x.Details).MaximumLength(2000);
    }
}

public class FacilityRequestQueryDtoValidator : AbstractValidator<FacilityRequestQueryDto>
{
    public FacilityRequestQueryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Status).Must(EnumRules.IsNullOrDefined<FacilityRequestStatus>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.PageSize).InclusiveBetween(1, PaginationSpecification.MaxPageSize)
            .WithMessage(localizer["Validation.PageSize", PaginationSpecification.MaxPageSize]);
    }
}

public class AnswerFacilityRequestDtoValidator : AbstractValidator<AnswerFacilityRequestDto>
{
    public AnswerFacilityRequestDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Status).Must(EnumRules.IsDefined<FacilityRequestStatus>).WithMessage(localizer["Validation.UnknownValue"]);
        RuleFor(x => x.Reply).MaximumLength(2000);

        // A closed request without an answer tells the facility nothing.
        RuleFor(x => x.Reply).NotEmpty().WithMessage(localizer["Validation.Required"])
            .When(x => string.Equals(x.Status, nameof(FacilityRequestStatus.Done), StringComparison.OrdinalIgnoreCase));
    }
}

internal static class PortalRules
{
    public static bool IsHead(string? role) => string.Equals(role, nameof(FacilityRole.DepartmentHead), StringComparison.OrdinalIgnoreCase);
    public static bool AreSections(List<string>? sections) => sections is { Count: > 0 } && sections.All(PortalSections.Grantable.Contains);
}
