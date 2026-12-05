# The admin dashboard walkthrough (2026-12-05)

Ahmed's narrated walkthrough of the current admin design: a 19:47 video, Arabic narration, RTL, dark
navy. This file is what the build follows for the admin shell and components. It supersedes
`docs/design/prototype/` where the two differ; the older prototype stays in the repo as history.

## Where this came from, and what is missing

The video itself was not in the repo: it arrived as an audio track plus five contact sheets (a frame
every 15 seconds, 0:00 to 19:30) and five full-resolution frames. The narration could not be
transcribed - every attempt returned "no speech detected" although the track is continuous speech
(mean -27 dB, one 1.5 s silence at the end) - so the words below come from the Arabic caption strip
burned into each frame, which is legible only at full resolution. A frame-by-frame pass needs the
video file; until then this file is grounded in the visuals and the captions of the five full frames.

## The palette the video uses

Sampled from the frames, against the tokens the admin already ships:

| Role | Video | Current token | Note |
| --- | --- | --- | --- |
| page ground | `#0b2d5a` | `#0c2c59` | same navy, one step |
| card / surface | `#153767` | `#153668` | same |
| deep navy (sidebar, hero, top-bar edges) | `#041839` | `#06183a` (`brand-midnight`) | same family |
| filled action (primary button, icon tile) | `#c1844b` | `#c4854a` (`accent`) | effectively unchanged |
| gold text (numbers, headings) | pale gold | `#ebd190` (`brand-gold-light`) | unchanged |
| paper (certificate preview) | `#fcfbf6` | `#ffffff` | certificate ground |
| status chips | dark grounds with a light word (green, red, amber) | `status-*-bg` / `status-*` | same idea |

So the colour system does not change. The video's "amber" is the existing gold accent seen against
navy, and the navy family is the same. What changed is the shell and the component set.

## The shell

- **Top bar**, full width, above the content and beside the nav: the AIAETAR mark and the section name
  at the inline start, a centred search field with a `ctrl K` hint, then an EN/AR toggle, a bell with a
  count, and the signed-in user chip (name and role) with a chevron.
- **Right nav** (RTL inline start), one column, grouped with small section labels: الرئيسية، الأفراد،
  المنشآت، البرامج، المدربون، الشهادات، الاعتمادات، الجودة، التقارير، المستخدمون والصلاحيات. A count
  badge sits on الشهادات (the open queue). The active row is a raised navy block with a gold edge.
  The user chip with the role sits at the bottom.
- **Role switcher**: a card marked PROTOTYPE at the bottom of the nav that switches the whole dashboard
  between roles (executive director, head of education and training, certificates officer, verification
  officer, training, audit, quality officer, public rights). It is a design aid for reviewing
  permissions, not a shipping feature.
- **Page header**: breadcrumb line, page title, a one-line description, then the action bar with the
  primary filled action at the inline end.

## Components

- **KPI card**: label at the inline start of the top row, a square icon tile (green, amber, red) at the
  inline end, a large gold number, a delta chip (▲ 12% with a dark green ground), and a sparkline with a
  soft area fill across the bottom of the card.
- **Chart card**: a header with the title and a segmented control (6 أسابيع / 12 شهر / جدول), a legend
  with two series (2026 solid gold, 2025 dashed blue), a smoothed line with an area fill, a y-axis on the
  inline start and a labelled end point.
- **Table**: sunken header row, row dividers, hover on the row, a status chip per row, an actions column
  at the inline end, and a pager with a page-size control at the bottom.
- **Status chip**: pill, dark ground with a light word, a dot or a bar for revoked, hollow for draft.
- **Buttons**: filled gold with dark text for the primary action, outline for secondary, quiet text for
  the third level; icon buttons in the top bar.
- **Tabs**: underline tabs on a card header (المعاينة / سجل الوثيقة).
- **Wizard**: a four-step stepper (type, holder, data, review) with the step title, the step body and a
  footer with back and continue.
- **Panels**: a notifications dropdown, a search dropdown with grouped results, a user menu, a
  confirmation dialog.
- **Document page**: data card at the inline start (document number, verification code, holder, program,
  dates, issuer, status chip) and the QR with the verification link under it; the certificate preview
  fills the rest with its own toolbar (download PDF, print) and the A4 size note.

## Screen inventory, in the order the video walks them

1. **Login** (0:00-0:30): navy ground, the mark, the form, one primary action; an error state follows.
2. **Dashboard** (0:30-3:00): greeting hero with three inline stats and two quick actions, four KPI
   cards, the issuance chart, and the top-bar dropdowns exercised in place.
3. **Certificate detail** (3:00-5:00): the data card, QR, verification link, certificate preview, tabs,
   the audit trail, and the status chip.
4. **Certificates register** (5:00-6:30): filters, status chips, paging, row actions.
5. **Issue wizard** (6:30-9:00): four steps, the certificate preview inside the review step.
6. **Approvals and bulk issue** (9:00-10:30): the queue with tabs and the batch screen.
7. **Verification** (10:30-11:00): the public verification result as the admin sees it.
8. **Programs and individuals** (11:00-12:30): lists, filters, a profile panel.
9. **Payments and expenses** (12:30-14:00): request lists with amounts and statuses.
10. **Library** (14:00-15:00): a grid of covers and a PDF viewer.
11. **Users, roles and permissions** (15:00-17:00): the permission matrix with per-cell toggles.
12. **Settings** (17:00-17:30): grouped settings forms.
13. **Mobile** (17:30-19:00): the dashboard, a certificate and the verify page on a phone.
14. **Certificate templates and the verification page** (19:00-19:30): the two template variants and
    the public result page.

## What the admin already matches, and what it does not

Matches: the navy palette, the gold accent, the RTL shell with the navy nav, the status chip set, the
table pattern, the Arabic/English catalogs, the document and certificate pages, the issue and approval
flows.

Does not match yet, and is what the next passes build:

- the top bar (search with `ctrl K`, notifications, user chip) - today the header only holds the
  language, theme and account controls;
- the nav list and its grouping, the count badge, and the role switcher;
- the KPI card with a delta chip and a sparkline, and the chart card with its segmented control;
- the four-step issue wizard as a stepper (the current screens are single forms);
- the tabbed document page with the audit trail beside the preview;
- the payments, expenses, library, settings and permissions-matrix screens, none of which have a
  backend yet.

## Open questions for Ahmed

- Is the gold used for both the brand and the actions, as it appears, or is the action colour a
  separate amber in his source file?
- Are the sections with no backend yet (الاعتمادات، التقارير، المدفوعات، المصروفات، المكتبة، الإعدادات)
  in scope now as screens, or later once their endpoints exist?
- Should the top-bar search be live now, or a placeholder until there is a search endpoint?
- The PROTOTYPE role switcher: confirm it is a design aid and stays out of the build.
