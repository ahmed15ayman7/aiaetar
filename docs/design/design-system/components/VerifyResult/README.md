# VerifyResult

The answer of the public verification page after a QR scan or a typed number: the live state of the record, not just a match.

**Props:** `status` valid | superseded | revoked | notfound · `record` {number, name, type, program, issued, issuer} · `note` a line of context (the replacing number, the revocation date).

Show only what the public verification policy allows (minimized fields). A superseded result names the newer document; a revoked one says the record is kept.
