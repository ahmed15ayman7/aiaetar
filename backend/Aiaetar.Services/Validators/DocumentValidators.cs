using FluentValidation;

using Aiaetar.Data.Enums;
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

        When(x => string.Equals(x.Kind, nameof(DocumentKind.ExternalCertificate), StringComparison.OrdinalIgnoreCase), () =>
        {
            RuleFor(x => x.ExternalIssuer).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(200);
            RuleFor(x => x.ExternalNumber).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(64);
            RuleFor(x => x.ExternalIssuedOn).NotNull().WithMessage(localizer["Validation.Required"]);
            RuleFor(x => x.ExternalValidUntil).NotNull().WithMessage(localizer["Validation.Required"])
                .GreaterThanOrEqualTo(x => x.ExternalIssuedOn).WithMessage(localizer["Documents.ExternalDates"]);
            RuleFor(x => x.ExternalUrl).Must(ExternalCertificateRules.IsIafLink).WithMessage(localizer["Documents.ExternalUrlInvalid"]).MaximumLength(512);
        });
    }
}

public class UpdateDocumentDtoValidator : AbstractValidator<UpdateDocumentDto>
{
    public UpdateDocumentDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Title).MaximumLength(200);
        RuleFor(x => x.TitleAr).MaximumLength(200);
        RuleFor(x => x.Summary).MaximumLength(4000);
        RuleFor(x => x.SummaryAr).MaximumLength(4000);
        RuleFor(x => x.ExternalIssuer).MaximumLength(200);
        RuleFor(x => x.ExternalNumber).MaximumLength(64);
        RuleFor(x => x.ExternalUrl).Must(ExternalCertificateRules.IsIafLink).WithMessage(localizer["Documents.ExternalUrlInvalid"]).MaximumLength(512);
    }
}

internal static class ExternalCertificateRules
{
    // The public page sends visitors there as the independent check, so no other site is taken.
    public static bool IsIafLink(string? value) => string.IsNullOrWhiteSpace(value)
        || (Uri.TryCreate(value.Trim(), UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps && uri.IsDefaultPort && uri.UserInfo.Length == 0
            && (uri.Host == "iafcertsearch.org" || uri.Host.EndsWith(".iafcertsearch.org", StringComparison.Ordinal)));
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
