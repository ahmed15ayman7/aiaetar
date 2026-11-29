# Select

The institute's dropdown. Never use a native `<select>`: its list is drawn by the operating system and ignores the identity. `Select` is a combobox button with a listbox popup: navy text, a gold check and gold side bar on the chosen option, a gold rule across the top of the popup, and a gold focus glow.

**Props:** `options` `{ value, label, hint?, disabled? }[]` (plain strings work too) · `value` (controlled) or `defaultValue` · `onChange(e)` receives an event-like object, so `e.target.value` works as with a native select · `placeholder` · `searchable` (on by default above 8 options) · `size: 'sm'` · `active` marks an applied filter · `disabled` · `required` · `name` adds a hidden input for forms · `id` · `aria-label`.

**Behaviour:** the list is rendered into `document.body` with fixed positioning and the top z-index, so no card, table or stacking context can cover or clip it; it follows the field on scroll and resize, aligns to the field's start edge (RTL or LTR), stays inside the viewport, and opens above when there is no room below. Keyboard: arrows, Home/End, Enter or Space to choose, Escape to close, type a letter to jump; focus returns to the button. A click outside closes it. `Field` with `options` renders this component, and `DataTable` uses it for column filters and rows per page.
