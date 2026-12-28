using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.DocumentService.Dtos;

using Microsoft.Extensions.Localization;

namespace Aiaetar.Services.Validators;

public class CreateDocumentDtoValidator : AbstractValidator<CreateDocumentDto>
{
    public CreateDocumentDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Kind).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(32);
        RuleFor(x => x.Title).MaximumLength(200);
        RuleFor(x => x.TitleAr).MaximumLength(200);
        RuleFor(x => x.Summary).MaximumLength(4000);
        RuleFor(x => x.SummaryAr).MaximumLength(4000);
        // The QR alphabet: no I, L, O or U.
        RuleFor(x => x.VerifyCode).Matches("^\\s*[0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{10}\\s*$")
            .When(x => !string.IsNullOrEmpty(x.VerifyCode)).WithMessage(localizer["Documents.CodeInvalid"]);
    }
}

public class UpdateDocumentDtoValidator : AbstractValidator<UpdateDocumentDto>
{
    public UpdateDocumentDtoValidator()
    {
        RuleFor(x => x.Title).MaximumLength(200);
        RuleFor(x => x.TitleAr).MaximumLength(200);
        RuleFor(x => x.Summary).MaximumLength(4000);
        RuleFor(x => x.SummaryAr).MaximumLength(4000);
    }
}

public class ApproveDocumentDtoValidator : AbstractValidator<ApproveDocumentDto>
{
    public ApproveDocumentDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.TwoFactorCode).NotEmpty().WithMessage(localizer["Validation.Required"]);
    }
}

public class WithdrawDocumentDtoValidator : AbstractValidator<WithdrawDocumentDto>
{
    public WithdrawDocumentDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Reason).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(500);
        RuleFor(x => x.TwoFactorCode).NotEmpty().WithMessage(localizer["Validation.Required"]);
    }
}
