# DataTable

The unified section screen's table: title, search, Excel export, navy header, striped rows and pagination. Every one of the 11 dashboard sections is built on it.

Every list in the dashboard is interactive, never display-only: search, column filters, sort, selection with bulk actions, a ⋮ menu per row, an expandable detail row, show/hide columns, compact density and rows per page.

**Interactive props:** `selectable` adds checkboxes (header selects every filtered row) · `bulkActions(selectedRows, clear)` returns the buttons for the navy selection bar · `rowActions(row)` returns `[{label, icon, onClick, danger, disabled}]` and `'-'` separators for the ⋮ menu · `renderDetail(row)` adds an expand arrow that opens a detail row · per column `filter: true` adds a filter select from that column's values and `filterValue(row)` gives the text to filter, search and sort on when the cell is rendered · `columnToggle` (default true) · `dense` · `hiddenColumns` · `onExport(rows)` receives the selected rows, or all filtered rows.

Active search and filters show as removable chips with «مسح الكل». Export and bulk actions write to the audit log in the consumer.

**Props:** `onRowClick(row)` makes rows clickable and keyboard-focusable (Enter opens) · `sortable` (default true; per column `sortable: false`) cycles a header through ascending, descending and off · `lang` · `title` · `columns` [{key, label, mono?, render?(row)}] · `rows` · `pageSize` (default 5) · `searchable` (default true) · `searchPlaceholder` · `onExport` (pass `null` to hide export) · `actions` extra toolbar nodes (e.g. an «إضافة» button) · `emptyText`.

Search filters across every column. Put codes and dates in `mono` columns, status in a `StatusBadge` render. Records are archived, never deleted, so the table has no delete action.

**Fits its space at any size.** The table measures its own natural width. When the columns fit, it is a table; when they do not (a phone, a tablet, a laptop with the side menu open, or simply many columns), each row becomes a card: the name-like column (`name`, `n`, `title`, `holder`, `client` or `fac`, else the first column) is the card title and every other value shows beside its column label. Cards sit in two columns when the table is 560px or wider, one column below that, and always on screens under 640px. Nothing is ever cut off at the edge. Text cells may wrap onto two lines in table mode; codes, numbers, dates and badges never wrap.

**Open rows:** while a row's details are open, the row keeps its gold highlight (not only on hover), and the details panel keeps its own readable colours when the pointer is over it.
