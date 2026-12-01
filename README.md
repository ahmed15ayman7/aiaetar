# AIAETAR Platform

The American Institute for Applied Education, Tourism and Administrative Research: public website, admin dashboard, certificates and verification, badges, and the institute magazine.

| Folder | What it is | Status |
|---|---|---|
| [`web/`](web/) | The current Next.js app: the public website (home, programs, trainers, contact, verify). Still contains the old in-app admin under `src/app/admin`, which `admin/` replaces. | Live code |
| [`admin/`](admin/) | The new admin dashboard (certificates, approvals, badges, payments, magazine, content, users), built from the prototype in `docs/design/prototype`. | Scaffolded (sign-in, 2FA, shell) |
| [`backend/`](backend/) | The .NET 10 API: data, business rules, certificates, verification, notifications. | Rules in place, scaffold plan awaiting approval |
| [`docs/`](docs/) | System scope, institute reference documents, design system, prototype, backend plan. | Reference |

## Run the public site

```bash
cd web
npm install
npm run dev
```

If the site is deployed on Vercel, set the project's **Root Directory** to `web`.
