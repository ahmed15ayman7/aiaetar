# In-app notifications and real-time updates (R2, first slice)

Status: **built** in `backend/` and `admin/` on `feat/realtime`, on top of `feat/validation`. The transport is SignalR,
the same one the bulk issue's progress bar already uses. Covered by 6 integration tests (who is told, read state, the
hub reaching one person and not another, a connection without a token refused).

## What was already there, and what this adds

| | Before | Now |
| --- | --- | --- |
| Notifications | email only: the `EmailMessages` outbox, 15 templates, opt-out, daily cap | plus the bell: `InAppNotifications`, pushed live |
| SignalR | `BulkIssueHub`, a group per upload | plus `NotificationsHub`, a group per person |
| The admin bell | counted the registers on each page load | shows the feed, and is pushed to |

The email catalogue is unchanged. Nothing here sends email, and nothing here is a second channel for a message that
already goes out by email.

## How it works

```text
a change (a draft submitted, a receipt uploaded, an article sent in, ...)
  └─ InAppNotificationEvents.<Event>(...)      who hears about it, and the values the line shows
       └─ IInAppNotificationService.QueueAsync  one row per recipient, in the caller's SaveChanges
            └─ (caller saves)
                 └─ PublishAsync                pushes what this request queued, to that person's open tabs
```

- **One row per recipient, decided when it is written.** The audience is resolved from the database at that moment
  (`certificate.submitted` goes to whoever holds `certificates.approve`), and the person who did the action is left
  out. A permission taken away later cannot leave a live subscription delivering someone else's work, because there
  are no permission subscriptions: the hub has one group per user and the server pushes only to it.
- **A failed push never fails the request.** The row is saved before the push; if the push throws, it is logged and
  the bell shows it on the next page load. The scope's rule - a notification never stops a certificate - is enforced
  by the order of the two steps, not by a try/catch around the business operation.
- **No wording in the database.** The row holds `Type` and the values (`PayloadJson`); the admin app writes the
  sentence from its own `messages/*.json`, in Arabic and English. Rewording needs no migration, and the two languages
  cannot drift apart in the table.
- **Dedupe.** `DedupeKey` names the state change (`certificate.submitted:{versionId}:{ticks}`). A retried action looks
  for its key first and adds nothing. It is a pre-check and **not** a unique index, on purpose: a duplicate-key
  violation would fail the save that issued the certificate.

## The event catalogue

| Type | Who | Raised when |
| --- | --- | --- |
| `certificate.submitted` | holders of `certificates.approve`, not the preparer | a draft is sent for approval |
| `certificate.returned` | the preparer only | an approver sends it back (in-system only, never email - scope) |
| `document.submitted` | `documents.approve`, not the preparer | a document draft is sent for approval |
| `badge.submitted` | `badges.approve`, not the preparer | a badge draft is sent for approval |
| `payment.receipt-submitted` | `payments.confirm` | a transfer receipt is recorded or uploaded |
| `magazine.submission-received` | `magazine.edit` | a writer sends an article through the public form |
| `magazine.submission-revised` | `magazine.edit` | the writer sends a new version |
| `verification.report-received` | `quality.view` (the CEO holds it) | a visitor reports a certificate that did not verify |
| `certificate.bulk-issue-finished` | whoever confirmed the upload | a bulk issue completes |
| `notification.email-gave-up` | `settings.manage` | an outbox message fails its fifth attempt |

**Deliberately not pushed:** register counts and dashboards, audit entries (too many, and sensitive), verification
attempts (public and high volume), expenses, library and settings. Those stay pages you open.

## The record

`InAppNotifications`: `UserId`, `Type`, `PayloadJson`, `DedupeKey`, `RelatedId`, `ReadAt`, `CreatedAt`. One row per
recipient, filtered by owner inside the specification (CLAUDE.md rule 12), so one person can never read or mark another
person's row. Retention: read rows after `ReadNotificationsDays`, unread ones after `UnreadRetentionDays`, swept every
six hours by `InAppNotificationRetentionJob`.

## The hub

`/api/v1/notifications/hub`, `[Authorize]`. The same JWT the API issues signs the connection in; the admin's BFF adds
the bearer token, so the browser never holds one, and the JwtBearer events the API already configures check that the
session is still open. A connection joins `user:{id}` and nothing else.

The admin reaches it through the BFF (`/api/backend/notifications/in-app/hub`) with **server-sent events or long
polling**: the admin's CSP is `connect-src 'self'`, and a web socket cannot pass a Next.js route handler. This is the
same choice `bulk-issue.tsx` already made, and it is why there is no token in the browser and no CSP change here.

**One API instance today.** The groups live in the process. With more than one instance, add the Redis backplane
(`Microsoft.AspNetCore.SignalR.StackExchangeRedis`) - the comment at the hub marks the spot.

## Endpoints (`/api/v1`)

| Method | Path | Access |
| --- | --- | --- |
| GET | `/notifications/in-app?unreadOnly=&pageIndex=&pageSize=` | signed in, own rows |
| GET | `/notifications/in-app/unread-count` | signed in, own rows |
| POST | `/notifications/in-app/{id}/read` | signed in, own rows (404 for anyone else's) |
| POST | `/notifications/in-app/read-all` | signed in, own rows |

## Configuration

| Setting | Default | |
| --- | --- | --- |
| `Notifications__InApp__ReadRetentionDays` | 30 | read rows are deleted after this |
| `Notifications__InApp__UnreadRetentionDays` | 90 | unread rows are kept this long |
| `Notifications__InApp__PageSize` | 20 | the bell's page size, and the largest page the API accepts |

## Migration `AddInAppNotifications`

New table `InAppNotifications`, three indexes (`UserId + CreatedAt`, `UserId + ReadAt`, `UserId + DedupeKey`), and a
cascade from `AspNetUsers`: a deleted account takes its own notifications with it.

## Development data

Six rows across the CEO, the certificates officer and IT: unread and waiting, read and done, one that came back to its
preparer, and one read row from 120 days ago - which the retention sweep removes on its first cycle, on purpose.

## Left for later

| What | Where it lands |
| --- | --- |
| Redis backplane | When the API runs as more than one instance |
| Browser push for public visitors | A separate decision; the client deferred it |
| WhatsApp | R2, as the scope says |
| Contact form submissions | The form writes to the web app's own Prisma table today; when it moves to the API it becomes an event like the others |
| The daily digest as the "nobody was looking" channel | Extend `DailyDigest` rather than adding instant email |
