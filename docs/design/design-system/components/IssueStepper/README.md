# IssueStepper

The six-step issuing journey every document goes through: إدخال البيانات ← مراجعة السجل ← توليد الأرقام ← توليد PDF ← الاعتماد والإتاحة ← التحقق الإلكتروني.

Record review checks enrolment (F05) and confirmed completion (F08), not LMS attendance or scores.

**Props:** `current` the zero-based active step · `steps` to override labels (keep six) · `label` accessible name.

Done steps turn gold with a check; the current step is navy with a pale-gold ring. Approval is a single step by the authorized officer. Stacks vertically under 560px.
