# QRCode

A real, scannable QR code for a document's verification link, drawn in the brand: navy modules on white, rounded finder eyes with gold-deep centres, and the official seal in the middle.

**Props:** `value` the full verification URL (`https://aiaetar.com/{lang}/verify/{code}`) · `logoSrc` the seal, optional · `caption` text under the code · `label` accessible name · `square` drops the rounded corners (used inside the certificate) · `lang`.

Error correction is level H, so up to 30% of the code can be covered; the seal takes about 6% and every code was checked with a QR reader. Keep the white quiet zone the component draws, never place the code on a coloured ground, and print it at 18 mm or larger. Needs the `qrcode-generator` library (listed in the system's libraries as `components/lib/qrcode.js`); without it the component shows a placeholder. `CertificateTemplate` uses it through `verifyUrl`.
