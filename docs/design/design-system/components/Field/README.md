# Field

A labelled input or select with an optional hint or error, the building block of every entry form.

**Props:** `label` · `type` · `placeholder` · `defaultValue` · `options` [{value,label,hint?}] renders the branded `Select` (never a native select) · `type: 'date'` renders the branded `DatePicker` (with `min` / `max`) · `mono` for numbers and codes (LTR, IBM Plex Mono) · `hint` · `error` replaces the hint and marks the field · `required` · `disabled` · `id`.

Labels sit above controls. Errors say what is wrong and how to fix it («رقم الهوية لازم يكون 14 رقم»). Use `mono` for national IDs, document numbers and dates.
