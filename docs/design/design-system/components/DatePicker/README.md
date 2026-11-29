# DatePicker

The institute's date field. Never use a native `<input type="date">`: its calendar is drawn by the browser and ignores the identity. The field shows the ISO date in IBM Plex Mono with a calendar icon and the weekday; the calendar opens with a gold rule on top, gold weekday initials, today ringed in gold and the chosen day in navy with a gold dot.

**Props:** `value` (controlled, `'YYYY-MM-DD'`) or `defaultValue` · `onChange(e)` with `e.target.value` · `min` / `max` (ISO) · `today` (ISO, defaults to the device date) · `format: 'long'` shows «24 نوفمبر 2026» instead of the ISO date · `placeholder` · `clearable` (default true) · `disabled` · `required` · `name` adds a hidden input · `id` · `aria-label`.

**Behaviour:** the week starts on Saturday. The month title opens a month grid; the arrows step months (years in the month grid). Keyboard: arrows move by day and week (mirrored in RTL), PageUp/PageDown by month (Shift for a year), Home/End to the week's ends, Enter to choose, Escape to close. The calendar is portalled to `document.body` like `Select`, so no card covers it. `Field` with `type: 'date'` renders this component.
