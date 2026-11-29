# ConfirmDialog

Confirms an action that changes a record's state, most often revoking or replacing a document, and captures the reason that goes into the record history.

**Props:** `title` · `body` · `tone` danger | info · `requireReason` true or a custom label: the confirm button stays disabled until a reason is written · `confirmLabel` · `cancelLabel` · `onConfirm(reason)` · `onCancel`.

Revocation never deletes: say so in the body. The page must build this confirmation itself; browser `confirm()` is not used.
