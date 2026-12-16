# The magazine (مجلة AIAETAR, Hospitality & Management Review)

A monthly magazine prepared in the dashboard, with its own public pages. Reading, downloading and printing are free
for everyone; preparing and publishing it are the magazine permissions.

## What is in the register

| Thing | What it holds |
| --- | --- |
| Category | Slug, name in both languages, order, active. The initial eight come from the scope: tourism and hospitality, management and leadership, quality and management systems, food safety, training and qualification, sustainability, digital technology, research and studies. |
| Issue | Printed number, year and month, title and cover topic in both languages, cover file, PDF file, status (`Draft`, `Scheduled`, `Published`), the schedule and the publish time. One issue per month and one per number. |
| Issue page | Page number, the two WebP renditions (normal and large) and the page text the reader's search reads. |
| Article | Slug, title in both languages, author, category, issue, summary and body in both languages, image, the page it opens in the reader, status (`Draft`, `Published`). |
| Submission | Tracking number, writer name and email, title, category, summary, the current file, the hash of the private link's token, consent, stage, decision note, versions and the stage trail. |
| Subscriber | Email and its hash, confirmation token, confirmation time, unsubscribe token, unsubscribe time. Never deleted. |
| Metric | One day's count of one kind (view, download, print) for one issue or one article. |

## Issue lifecycle

```
Draft ──schedule (Cairo time, PDF needed)──► Scheduled ──publish──► Published
  └────────────────── publish by hand ─────────────────────────────────▲
```

- Scheduling takes a Cairo wall-clock time from the dashboard and stores UTC. A time in the past is refused, and so
  is scheduling or publishing without the issue PDF.
- Publishing an issue publishes its draft articles with it.
- A published issue cannot be edited: the archive is complete and nothing is deleted.
- `PUT /magazine/issues/{id}/pages` takes the whole set of page renditions at once (page number, normal and large
  image file ids, page text). That is the seam the PDF-processing worker calls after it renders the uploaded PDF;
  the worker itself is not part of this slice.

## Submissions and the editorial workflow

The public form needs no account: full name, email, title, category, summary, a Word or PDF file, and the publishing
policy accepted. The response carries the tracking number `MAG-{year}-{0007}` and a private status link.

- Only the SHA-256 of the link's token is stored, so a copy of the database cannot open anyone's file.
- The stages are `Received`, `InReview`, `Accepted`, `RevisionsRequested`, `Rejected`, `Scheduled`, `Published`, and
  every change is appended to the trail with its note.
- A new version can be sent from the same link while the piece is under review or after revisions were requested.
  Earlier versions are kept; the newest file is the one the editor sees.
- Only an accepted submission can be scheduled into an issue.

## The newsletter

Double opt-in. `POST /public/magazine/subscriptions` records a pending subscriber with a confirmation token; only
opening the confirmation link sets the confirmation time. Unsubscribing sets a time and keeps the row.

**Gap, stated plainly:** the confirmation and unsubscribe links are recorded but not yet mailed. Every other email in
the system goes through the notification queue; the magazine's emails (submission stage changes, the confirmation
link, the issue announcement with its cover and top articles) need their templates and queue calls, which this slice
does not add. Until they exist, an operator has to send those links by hand.

## Reader counters

`POST /public/magazine/metrics` with an issue or an article id and a kind (`View`, `Download`, `Print`) increments
that day's count. The increment is one database upsert keyed on the subject, the kind and the day, so two readers at
the same moment never lose a count. An unknown kind is ignored rather than refused, because a counter must never
break a reader's page. The dashboard and the monthly report that read these numbers are not part of this slice.

## Public pages

| Route | What it answers |
| --- | --- |
| `GET /api/v1/public/magazine` | Latest published cover, newest published articles, active categories, recent issues |
| `GET /api/v1/public/magazine/issues?year=` | The library, newest first, filtered by year |
| `GET /api/v1/public/magazine/issues/{year}-{month}` | One published issue: cover, PDF, pages with their image URLs, its articles, and the reader link |
| `GET /api/v1/public/magazine/articles/{slug}` | One published article, with its category, its issue and the link that opens the reader at its page |

A draft issue or a draft article answers 404. The flipbook reader itself (`/magazine/issues/{year}-{month}/read#p=12`)
is frontend work: this slice gives it the page images, the page text and the read links it needs.

## Permissions

| Permission | Who has it | What it allows |
| --- | --- | --- |
| `magazine.edit` | Editor-in-Chief, Editor, CEO | Categories, issues, articles, decisions on submissions |
| `magazine.publish` | Editor-in-Chief, CEO | Scheduling and publishing issues, publishing articles, scheduling a submission into an issue |
| `content.manage` | Editor-in-Chief, Editor, CEO, System Administrator | Public site content |
| `inbox.view` | Editor-in-Chief, CEO | The inbox |

The two magazine roles already existed in the repository and have no permission on certificates or trainee data.

## API (dashboard)

| Method | Route | Permission |
| --- | --- | --- |
| GET/POST/PUT | `/api/v1/magazine/categories` | `magazine.edit` |
| GET | `/api/v1/magazine/issues`, `/issues/{id}` | `magazine.edit` |
| POST/PUT | `/api/v1/magazine/issues`, `/issues/{id}` | `magazine.edit` |
| PUT | `/api/v1/magazine/issues/{id}/pages` | `magazine.edit` |
| POST | `/api/v1/magazine/issues/{id}/schedule`, `/publish` | `magazine.publish` |
| GET | `/api/v1/magazine/articles`, `/articles/{id}` | `magazine.edit` |
| POST/PUT | `/api/v1/magazine/articles`, `/articles/{id}` | `magazine.edit` |
| POST | `/api/v1/magazine/articles/{id}/publish` | `magazine.publish` |
| GET | `/api/v1/magazine/submissions`, `/submissions/{id}` | `magazine.edit` |
| POST | `/api/v1/magazine/submissions/{id}/decide` | `magazine.edit` |
| POST | `/api/v1/magazine/submissions/{id}/schedule` | `magazine.publish` |

The public form, the writer's private link, the newsletter and the counters are on
`/api/v1/public/magazine/...`, anonymous and rate limited on the form.

## Migrations

`AddMagazine` creates the four content tables; `AddMagazineSubmissions` adds the submission, version, event,
subscriber and metric tables.

## Tests

- `MagazineTests` (5): an issue drafted and published then found by its month, publishing refused without the PDF,
  one issue per month and per number, an article's slug and its absence until published, and the anonymous home page.
- `MagazineSubmissionTests` (5): a submission without an account and its private link, the form's three refusals
  (consent, file, email), revisions keeping the old version and refused after acceptance, double opt-in and unknown
  links, and the counters accepting views without failing on a bad kind.
