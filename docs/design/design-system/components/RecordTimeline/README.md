# RecordTimeline

The history of one record, from the audit log: issue, edits, approval, replacement, revocation, exports. Nothing is ever removed from it.

**Props:** `events` [{kind: issue | approve | edit | replace | revoke | view | export, action, at, actor, note}] newest first.

Use it on a document's page and in the quality section. Timestamps are ISO in mono; the actor names a person and role.
