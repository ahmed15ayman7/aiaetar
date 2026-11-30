using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.NotificationSpecifications;

// The outbox is an institute record (audit.view / settings.manage), not owned by a user: no owner parameter.
public class EmailMessageWithSpecs : BaseSpecification<EmailMessage>
{
    // The send log, newest first.
    public EmailMessageWithSpecs(EmailMessageFilter filter, PaginationSpecification paging)
        : base(BuildPredicate(filter))
    {
        ApplyOrderByDescending(x => x.CreatedAt);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    public EmailMessageWithSpecs(EmailMessageFilter filter)
        : base(BuildPredicate(filter))
    {
    }

    // The dispatcher's next batch: due, most important first, then oldest. Served by (Status, NextAttemptAt).
    public static EmailMessageWithSpecs Due(DateTime now, int take)
    {
        var spec = new EmailMessageWithSpecs(x => x.Status == EmailStatus.Pending && x.NextAttemptAt <= now);
        spec.ApplyOrderBy(x => x.Priority);
        spec.ApplyThenBy(x => x.CreatedAt);
        spec.ApplyPaging(0, take);
        return spec;
    }

    // For the daily limit: messages sent since a moment (served by SentAt).
    public static EmailMessageWithSpecs SentSince(DateTime since) =>
        new(x => x.Status == EmailStatus.Sent && x.SentAt >= since);

    // "Already queued for this?": one reminder per certificate, one digest per day, and so on.
    public static EmailMessageWithSpecs ForRelated(string templateKey, IReadOnlyCollection<Guid> relatedIds) =>
        new(x => x.TemplateKey == templateKey && x.RelatedId != null && relatedIds.Contains(x.RelatedId.Value));

    public static EmailMessageWithSpecs CreatedSince(string templateKey, DateTime since) =>
        new(x => x.TemplateKey == templateKey && x.CreatedAt >= since);

    private EmailMessageWithSpecs(Expression<Func<EmailMessage, bool>> criteria)
        : base(criteria)
    {
    }

    private static Expression<Func<EmailMessage, bool>> BuildPredicate(EmailMessageFilter f) =>
        x => (f.Status == null || x.Status == f.Status)
            && (f.TemplateKey == null || x.TemplateKey == f.TemplateKey)
            && (f.PersonId == null || x.PersonId == f.PersonId)
            && (f.UserId == null || x.UserId == f.UserId)
            && (f.From == null || x.CreatedAt >= f.From)
            && (f.To == null || x.CreatedAt < f.To);
}

public sealed record EmailMessageFilter(EmailStatus? Status, string? TemplateKey, Guid? PersonId, Guid? UserId, DateTime? From, DateTime? To);
