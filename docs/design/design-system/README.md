AIAETAR (المعهد الأمريكي للدراسات التطبيقية للسياحة والبحوث الإدارية) builds on one idea: **a record that is never erased**. Every certificate carries a unique number, a verification code and a QR linked to a real database record. A document is revoked or replaced, never deleted. The interface should feel institutional, exact and calm: royal navy for authority, gold only where something deserves distinction.

This system covers phases A–C of the platform: the shared foundation (accounts, roles, the unified section screen, audit log), the electronic certificate and verification system, and the central dashboard. The LMS (courses, tests, attendance and results) is out of scope, so the dashboard has 9 sections: the attendance and assessment sections are left out.

## Content fundamentals

- **Arabic first, English second.** Every screen is RTL Arabic by default (`dir="rtl"`, `lang="ar"`) with an English toggle. Call `Aiaetar.setLang('en')` and set `dir="ltr"` on the root to switch: every component's built-in labels, the pager arrows and the sidebar side follow. In English, body text is Open Sans and headings Montserrat. On certificates, Arabic leads and English follows beneath it in `en-eyebrow` or `en-body`.
- **Write in Modern Standard Arabic** for interface labels and documents: «إصدار الشهادة»، «إلغاء الوثيقة»، «تصدير Excel». Keep sentences short and active. Address the user directly in hints («اكتب سبب الإلغاء، وسيُسجَّل في سجل الوثيقة»).
- **Name things the way the institute does.** Certificate wording comes verbatim from the approved certificate package (32 types). The six models in use: `INST` شهادة تأهيل مؤسسي وإعداد فني، `OPS` شهادة الجاهزية التشغيلية وتطبيق نظام HACCP (institutions)؛ `DIP` شهادة الدبلومة المهنية، `AUD` شهادة تأهيل مراجع نظم إدارة (ISO)، `TRN` شهادة إتمام برنامج تدريبي متخصص، `FEL` شهادة اعتماد مهني وزمالة استشارية (individuals).
- **Status words are fixed:** سارية Valid · مستبدلة Superseded · ملغاة Revoked · بانتظار الاعتماد Pending approval · مسودة Draft. Never invent synonyms.
- **Never claim ISO certification.** AIAETAR issues qualification and training documents. ISO conformity certificates come from an independent certification body and must never appear as an AIAETAR document type.
- **Numbers and codes are Latin digits** in `code` / `code-small` (IBM Plex Mono), isolated LTR inside Arabic text: `AIAETAR-TRN-123` (document numbers follow the package: `AIAETAR-{MODEL}-{NNN}`), `AIAETAR-IMS-QA-PRO-001-R00`. Dates are ISO `2026-10-14` in tables.
- **No emoji, no exclamation marks, no marketing adjectives** in the dashboard or on documents.
- Names in mock-ups are written plainly, without an «مثال:» prefix. People's records follow one personal-data model (name in Arabic and English, gender, Egyptian national ID, date of birth, governorate, address, mobile, email); the national ID is masked in lists and shown in full only on request, and that view is written to the audit log.

## Visual foundations

### Color
- Two themes. **Dashboard (light)** is the working surface: `bg` ground, `surface` cards, `surface-sunken` stripes and toolbars, `ink` text. **Site (navy)** is the public site and the verification page: `bg` is royal navy, `heading` turns pale gold.
- `brand-navy` is the identity: the dashboard sidebar, table headers and the certificate frame are always navy in both themes, with `on-navy` text.
- **Gold is for distinction, used once per view.** The primary action uses `accent` with `on-accent` text (never white on gold: it fails contrast). Gold-toned text uses `accent-ink`. `brand-gold-light` is the highlight on navy and the dark-theme focus ring.
- Document status has its own semantic set, separate from the brand: `status-valid`, `status-superseded`, `status-revoked`, `status-pending`, `status-draft`, each with a `-bg`. Status is always shown with its word too, never by color alone; revoked uses a bar, draft a hollow dot.
- Every text pair named in a token's usage holds 4.5:1 in both themes; `line-strong` and `focus-ring` hold 3:1.

### Type
- Arabic: **Cairo** (`ar-*` styles). English headings: **Montserrat** (`en-display`, `en-h2`, `en-eyebrow`); English body: **Open Sans** (`en-body`). These are the families the codebase loads through `next/font/google`. Codes: **IBM Plex Mono** (`code`, `code-small`). Certificates set the title and the holder's name in **Amiri**, the name in a gold gradient.
- Page title `ar-h1`, sections `ar-h2`, cards and dialogs `ar-h3`, body `ar-body`, labels and buttons `ar-label`, hints `ar-caption`.
- Uppercase only in English eyebrows, with `0.12em` tracking.

### Space, shape, depth
- Spacing steps `space-1` … `space-7` (4 → 48px). Cards pad `space-5`; tables pad cells `space-3` × 14px; page sections are `space-6` apart; the page side gutter never drops below `space-4`.
- Radius: buttons, cards and tables `radius-lg` (10px, the codebase `--radius`); inputs `radius-md`; small toolbar buttons `radius-sm`; dialogs and the verification result `radius-xl`; badges and chips `radius-pill`.
- Depth is quiet: `shadow-card` on cards and tables, `shadow-dialog` on dialogs and the certificate preview. `shadow-gold-glow` belongs to the public site's gold-pulse animation only.
- Borders are hairlines in `line`; form controls use `line-strong`.

### States
- Dropdowns are always `Select`: the list opens in the identity (gold check and side bar on the chosen option, gold rule on top), never the operating system's native list. Dates are always `DatePicker`, never the browser's date input.
- Focus: a solid 2px `focus-ring` outline with 2px offset on every interactive element.
- Hover: buttons step to `accent-hover` or `surface-sunken`; table rows wash to `brand-gold-pale` with `brand-navy` text.
- Disabled: 50% opacity, no pointer.
- Motion is limited to color transitions of 150ms; respect `prefers-reduced-motion`.

### Documents
- Certificates use **one configurable A4 template** for every model (`CertificateTemplate`): diagonal metallic bands in gold and navy at the corners, a white card with a gold metallic rule, the three logos (NQI/EOS, the seal, Oxford College of Economics), the title in Amiri over a gold rule, the holder's name in gold, a details strip, and a footer with the QR, number, date and two signatures. Site colors only: navy and the gold family, never green. The template always prints on paper colors, whatever the theme.
- Every document carries a real **QR code** (`QRCode`) that opens `https://aiaetar.com/{lang}/verify/{code}`: navy on white, gold-deep eye centres, the seal in the middle, error correction H.
- The watermark is the **guilloche** in `assets/Patterns/` plus the greyed seal and a slanted «AIAETAR», at the `mid` level by default. A revoked document is overprinted «ملغاة», a superseded one «مستبدلة», a draft «مسودة».

## Layout

- Dashboard: the navy `Sidebar` on the right (RTL) with the home entry and the 9 sections, content on `bg` to its left. Each section is the same screen: page title, `StatCard` row where useful, then a `DataTable` with search, Excel export and pagination.
- Issuing a document always shows the six-step `IssueStepper`; approval is one step by the authorized officer.
- Notifications are in-app only (`NotificationList`). No email, SMS or WhatsApp.

## Iconography

- **Lucide** line icons, the set the codebase uses through `lucide-react`: 24px grid, 2px stroke, round caps, drawn in `currentColor` at 16px inside the interface. The icons in `assets/Icons/` are the ones this system uses; the bundle carries the same paths inline (`Icon` component).
- One icon per dashboard section (see `Sidebar`). Directional icons mirror in RTL.
- The dashboard header uses icon buttons, each with a tooltip and an accessible name: `search`, `languages` (AR/EN), `monitor`/`moon`/`sun` (theme), `bell` with a count badge, and an account chip whose menu holds profile, `settings` and sign-out (`log-out`). Sign-out opens its own confirmation page; it never sits in the page header as a plain button.
- No emoji, no filled icon styles, no illustrations in the dashboard.

## Logos

- `assets/Logos/aiaetar-seal.png` is the official badge (QMS – IMS). Use it **unaltered**, as the IMS Coding Guide requires: no recoloring, cropping or added effects. Minimum 32px in the sidebar, 9% of certificate width on documents.
- `partner-nqi-eos.jpg` and `partner-oxford.jpg` are the partner logos that flank the seal on certificates; print them with `mix-blend-mode: multiply` so their white grounds disappear on paper.
- `aiaetar-wordmark-ar.jpg` is the Arabic wordmark on a light ground; use it only on light surfaces.
