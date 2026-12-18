using Microsoft.Extensions.Localization;

using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.SettingsService.Dtos;

namespace Aiaetar.Services.Validators;

public class UpdateSystemSettingsDtoValidator : AbstractValidator<UpdateSystemSettingsDto>
{
    // A day, at the shortest, to a year at the longest: long enough for any shift pattern, short enough to notice a
    // typo that would keep a session alive for a decade.
    public const int MinSessionMinutes = 15;
    public const int MaxSessionMinutes = 525_600;

    public UpdateSystemSettingsDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.InstituteNameAr).NotEmpty().MaximumLength(200).WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.InstituteNameEn).NotEmpty().MaximumLength(200).WithMessage(localizer["Validation.Required"]);
        RuleFor(x => x.ContactEmail).NotEmpty().EmailAddress().MaximumLength(256)
            .WithMessage(localizer["Validation.InvalidEmail"]);
        RuleFor(x => x.VerificationBaseUrl).NotEmpty().MaximumLength(512)
            .Must(BeAnAbsoluteHttpsUrl).WithMessage(localizer["Validation.InvalidUrl"]);
        RuleFor(x => x.SessionMinutes).InclusiveBetween(MinSessionMinutes, MaxSessionMinutes)
            .WithMessage(localizer["Validation.SessionMinutes", MinSessionMinutes, MaxSessionMinutes]);
        RuleForEach(x => x.Extra).Must(x => x.Key.Length is > 0 and <= 100 && x.Value.Length <= 2000)
            .WithMessage(localizer["Validation.Required"]);
    }

    // Plain http only on this machine (localhost, 127.0.0.1): the local stack serves the public site over http, and
    // a loopback link printed on a certificate reaches nobody anyway.
    private static bool BeAnAbsoluteHttpsUrl(string value) =>
        Uri.TryCreate(value, UriKind.Absolute, out var uri)
        && (uri.Scheme == Uri.UriSchemeHttps || (uri.Scheme == Uri.UriSchemeHttp && uri.IsLoopback))
        && !string.IsNullOrWhiteSpace(uri.Host);
}
