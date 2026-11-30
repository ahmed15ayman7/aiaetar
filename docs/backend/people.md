# People registry (People feature)

Status: **done** in `backend/`. Covered by unit and integration tests, and run end to end against Postgres + Redis.

## What it holds

There is one record per person. **Trainee**, **trainer** and **staff** are roles on that record, so a trainer who later attends a program is not entered twice. A trainer role carries a specialty and bio in both languages.

| Field | Stored as | Notes |
|---|---|---|
| English name | text | Required, English letters only, written as on the ID. For a passport, exactly as printed. |
| Arabic name | text | Arabic letters only. Required for trainees. |
| ID document | `NationalId` or `Passport` | |
| ID number | **AES-256-GCM ciphertext** (`v1:…`) + HMAC column | Normalized first: spaces and dashes removed, passports uppercased. |
| Nationality | ISO code, e.g. `EG` | A national ID implies `EG`. |
| Birth date, gender | | **Filled from a national ID** (century, date, odd/even digit), overriding anything typed. Typed only for passports. |
| Mobile | **AES-256-GCM ciphertext** + HMAC column | Normalized to E.164 (`01001234567` → `+201001234567`). Required for trainees. |
| Email | text, lowercased | Required for trainees. |
| `SearchText` | normalized names + email | Normalization: hamza forms → ا, ة → ه, ى → ي, diacritics and tatweel removed, Latin lowercased. Rewritten on every save. |

Records are never hard-deleted: they are referenced by certificates and enrollments, and the scope keeps data forever. A soft-deleted record disappears from lists, but its ID number stays reserved.

## Protection

- **Encryption at rest.** The keys live outside the database: `Encryption__Keys__1` and `Encryption__HmacKey` (32 random bytes each, base64). Locally they go in user-secrets.
- **Key rotation.** Each value is prefixed with its key version. Rotating means adding `Encryption__Keys__2`, setting `Encryption__CurrentKeyVersion=2`, and keeping key 1 so old rows still decrypt.
- **Masked by default.** Every list and details response masks the ID (`2950••••••••38`) and the mobile (`+2010•••••433`). The full values come only from `POST /people/{id}/reveal`, which needs `people.view-sensitive`. Each reveal is logged with who and whom, and it moves to the audit log when the Audit feature lands.
- **Lookups by ID go in a POST body, never in a URL.**
- **No duplicates, guaranteed twice:**
  - **Service check:** registering an ID document that already exists answers **409 `People.DuplicateIdNumber` with the existing person in `data`**, so the screen links to them instead of creating a copy.
  - **Database guard:** a unique index on the HMAC column stops two simultaneous registrations, and the loser gets the same 409.

## Endpoints (`/api/v1/people`)

| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/people` | `people.view` | `search`, `role`, `nationality`, `gender`, `incompleteOnly`, `pageIndex`, `pageSize` (25 by default, up to 100). Sorted by name. |
| GET | `/people/{id}` | `people.view` | Details and roles, masked |
| POST | `/people/lookup` | `people.view` | Exact match by ID document type + number (body), e.g. while registering a trainee |
| POST | `/people` | `people.manage` | Register |
| PUT | `/people/{id}` | `people.manage` | Edit fields and roles. Changing the ID number re-runs the duplicate check. |
| POST | `/people/{id}/reveal` | `people.view-sensitive` | Full ID number and mobile |
| GET | `/people/name-suggestion?arabicName=` | `people.manage` | English spelling suggestion |

How `search` works:

- **Names:** both languages, matching any part of the name.
- **Email:** matches any part.
- **National ID, passport and mobile:** exact match only, since they're encrypted. A partial ID finds nothing.

"Incomplete" (بيانات ناقصة) means missing the Arabic name, the email or the mobile.

The English-name suggestion comes from a dictionary of about 90 common Egyptian names with their usual spellings, and falls back to letter-by-letter spelling for staff to correct. The UI shouldn't offer it for passport holders.

## Development data

In Development there are 65 sample people (fixed seed, so every machine gets the same records) with valid-shaped national IDs and Arabic/English name pairs. Edge cases:

- a Saudi passport holder;
- someone who is both trainer and trainee (national ID `28503150101234`, mobile `01001112233`);
- a staff member with no contact details;
- 200-character names in both languages;
- one soft-deleted record.

## Left for later

| What | Where it lands |
|---|---|
| Photo upload (`PhotoFileId`; storage exists, the upload endpoint doesn't) | R2 (trainer photos) |
| "Has certificates" and "program or cohort" filters | Certificates and Programs features |
| Recording reveals and edits in the audit log | Audit feature |
| Excel import with automatic linking of existing IDs | Bulk issue, inside Certificates |
| A trigram index (`pg_trgm`) on `SearchText` for typo-tolerant search | When the registry grows beyond a few thousand rows; today a scan is fast enough |
| A Postgres-backed test (Testcontainers) for the search SQL | When CI has Docker. The current tests run on SQLite. |
