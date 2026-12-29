# Facilities registry (Facilities feature, R1b)

Status: **done** in `backend/` for the registry itself. Covered by 7 integration tests. The badge register, the
printed approval minutes and the contracts module build on it.

## What it holds

A facility is an organisation the institute deals with: the body a contract cohort belongs to, and the holder of the
organisation certificates. The people who sign in for it are facility accounts, described in
[facility-portal.md](facility-portal.md).

| Field | Notes |
|---|---|
| Name, `NameAr` | English is required; the API answers one field per culture and the edit form gets both |
| Commercial register | Optional. Unique where present, compared uppercase, so two spellings cannot both register |
| Activity, `ActivityAr` | e.g. hotels and resorts |
| Sites, `SitesAr` | The departments and sites a qualification scope covers. The badge guide (condition 6) does not let a scope reach a branch that is not listed |
| Email, phone, address (both languages) | Contact data, shown to staff only |
| Logo file id | JPEG or PNG up to 2 MB. Printed on the facility's reports, with the logo of its holding beside it when that has one |
| Holding, contract number and dates | Optional; the portal shows them to the general manager |
| `IsActive` | Retiring keeps the row, because certificates already issued in the facility's name point at it |
| `SearchText` | Names, register, activity and email, lowercased, rewritten on every save |

Records are never hard-deleted. Retiring is the way out, and a retired facility cannot hold a new certificate.

## Endpoints (`/api/v1/facilities`)

| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/facilities` | `facilities.view` | `search`, `isActive`, paging (25 by default, up to 100), sorted by name |
| GET | `/facilities/{id}` | `facilities.view` | details, both languages |
| POST | `/facilities` | `facilities.manage` | register |
| PUT | `/facilities/{id}` | `facilities.manage` | edit, including reactivating |
| POST | `/facilities/{id}/deactivate` | `facilities.manage` | retire |
| POST | `/facilities/{id}/logo` | `facilities.manage` | multipart `file`; replaces the logo |
| POST | `/holdings/{id}/logo` | `facilities.manage` | the same for a holding; shows on the reports of all its facilities |

A duplicate commercial register answers **409 `Facilities.DuplicateCommercialRegister`**; retiring twice answers
**409 `Facilities.AlreadyInactive`**. Both carry the stable `errorCode`, with messages in the request's language.

## Permissions

Two new permissions, `facilities.view` and `facilities.manage`, neither sensitive and neither requiring 2FA. They are in
the role templates for the CEO, the head of education (both), and the certificates officer and quality manager (view), so
the officer can pick a facility holder without gaining the ability to edit the registry.

## Certificates

A certificate's holder is now a person **or** a facility: the person column is nullable, a facility column was added, and
exactly one is set. The 11 templates that were marked R1b are active:

- **Facility only:** ORG, EXC, QSE, PAR, QSA.
- **Either holder:** IMS, QMS, EMS, OHS, FSMS, HACCP.

Drafting checks the template's holder kind (**400 `Certificates.HolderKindMismatch`**), refuses a retired facility
(**400 `Certificates.FacilityInactive`**), and freezes the facility's two names as the holder snapshot. A facility
certificate has no enrollment and no program, so `{prog}`, `{hours}`, `{from}` and `{to}` are not filled for it; the
template's own fields (`scope`, `sites`, `level`, `reason`, `from`) carry the content.

## Development data

Six facilities, so every screen has something to show:

- two complete ones with contact details and sites;
- one with no commercial register;
- one retired, still holding its register;
- one with a 200-character name in both languages;
- one with no contact details at all.

## Left for later

| What | Where it lands |
|---|---|
| Contact people per facility (general manager, quality manager) as `Person` roles | With the notifications that address them (badge expiry) |
| Document upload | Files feature in R1b |
| Contract value and linked programs | Contracts module (R2) |
| Facility certificates in bulk issue (an .xlsx of facilities rather than people) | With the bulk-issue follow-up, when the institute asks for it |
