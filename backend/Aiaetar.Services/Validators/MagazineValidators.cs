using FluentValidation;

using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.MagazineService.Dtos;

using Microsoft.Extensions.Localization;

namespace Aiaetar.Services.Validators;

public class UpsertMagazineCategoryDtoValidator : AbstractValidator<UpsertMagazineCategoryDto>
{
    public UpsertMagazineCategoryDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Name).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(120);
        RuleFor(x => x.NameAr).MaximumLength(120);
        RuleFor(x => x.Slug).MaximumLength(64);
        RuleFor(x => x.Order).InclusiveBetween(0, 10000).WithMessage(localizer["Validation.Range", 0, 10000]);
    }
}

public class CreateMagazineIssueDtoValidator : AbstractValidator<CreateMagazineIssueDto>
{
    public CreateMagazineIssueDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Title).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(200);
        RuleFor(x => x.TitleAr).MaximumLength(200);
        RuleFor(x => x.CoverTopic).MaximumLength(300);
        RuleFor(x => x.CoverTopicAr).MaximumLength(300);
        RuleFor(x => x.Month).InclusiveBetween(1, 12);
        RuleFor(x => x.Year).InclusiveBetween(2000, 2100);
    }
}

public class UpdateMagazineIssueDtoValidator : AbstractValidator<UpdateMagazineIssueDto>
{
    public UpdateMagazineIssueDtoValidator()
    {
        RuleFor(x => x.Title).MaximumLength(200);
        RuleFor(x => x.TitleAr).MaximumLength(200);
        RuleFor(x => x.CoverTopic).MaximumLength(300);
        RuleFor(x => x.CoverTopicAr).MaximumLength(300);
    }
}

public class ScheduleMagazineIssueDtoValidator : AbstractValidator<ScheduleMagazineIssueDto>
{
    public ScheduleMagazineIssueDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.ScheduledAt).NotEmpty().WithMessage(localizer["Validation.Required"]);
    }
}

public class SetMagazineIssuePagesDtoValidator : AbstractValidator<SetMagazineIssuePagesDto>
{
    public SetMagazineIssuePagesDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Pages).NotEmpty().WithMessage(localizer["Validation.Required"]);
        RuleForEach(x => x.Pages).ChildRules(page =>
        {
            page.RuleFor(p => p.PageNumber).GreaterThan(0);
        });
    }
}

public class CreateMagazineArticleDtoValidator : AbstractValidator<CreateMagazineArticleDto>
{
    public CreateMagazineArticleDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Title).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(300);
        RuleFor(x => x.TitleAr).MaximumLength(300);
        RuleFor(x => x.Author).NotEmpty().WithMessage(localizer["Validation.Required"]).MaximumLength(200);
        RuleFor(x => x.Summary).MaximumLength(1000);
        RuleFor(x => x.SummaryAr).MaximumLength(1000);
        RuleFor(x => x.Slug).MaximumLength(160);
        RuleFor(x => x.BodyHtml)
            .NotEmpty().WithMessage(localizer["Validation.ArticleBodyRequired"])
            .MaximumLength(200000).WithMessage(localizer["Validation.ArticleBodyTooLong"]);
        RuleFor(x => x.BodyHtmlAr).MaximumLength(200000).WithMessage(localizer["Validation.ArticleBodyTooLong"]);
        RuleFor(x => x.PageNumber).InclusiveBetween(1, 10000).WithMessage(localizer["Validation.Range", 1, 10000]);
    }
}

public class UpdateMagazineArticleDtoValidator : AbstractValidator<UpdateMagazineArticleDto>
{
    public UpdateMagazineArticleDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        RuleFor(x => x.Title).MaximumLength(300);
        RuleFor(x => x.TitleAr).MaximumLength(300);
        RuleFor(x => x.Author).MaximumLength(200);
        RuleFor(x => x.Summary).MaximumLength(1000);
        RuleFor(x => x.SummaryAr).MaximumLength(1000);
        // Only when the body is sent: the service keeps the stored value when it is null, so requiring it here would
        // lock an existing article with an empty body out of every other edit.
        RuleFor(x => x.BodyHtml)
            .NotEmpty().WithMessage(localizer["Validation.ArticleBodyRequired"])
            .When(x => x.BodyHtml is not null);
        RuleFor(x => x.BodyHtml).MaximumLength(200000).WithMessage(localizer["Validation.ArticleBodyTooLong"]);
        RuleFor(x => x.BodyHtmlAr).MaximumLength(200000).WithMessage(localizer["Validation.ArticleBodyTooLong"]);
        RuleFor(x => x.PageNumber).InclusiveBetween(1, 10000).WithMessage(localizer["Validation.Range", 1, 10000]);
    }
}

public class DecideSubmissionDtoValidator : AbstractValidator<DecideSubmissionDto>
{
    public DecideSubmissionDtoValidator(IStringLocalizer<SharedResource> localizer)
    {
        // The note is optional on every decision; only its length is bounded.
        RuleFor(x => x.Note).MaximumLength(2000).WithMessage(localizer["Validation.MaxLength", 2000]);
    }
}
