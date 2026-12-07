"use client";

import { useState } from "react";

import { FormFooter } from "@/components/form";

// A register's filters. Every list page carried its own copy of the same form: a hidden field holding the state the
// chips set, a select, a search box and a submit button. This is that form once.
//
// It is still a plain GET form - the browser builds the query string from the named inputs, the page stays a server
// component, and a filtered view is still a URL you can share. The hook only holds what is typed, so a select and a
// search box behave exactly as they did.

export type FilterField =
  | { kind: "search"; name: string; label: string; placeholder: string; width?: string }
  | { kind: "select"; name: string; label: string; allLabel: string; options: { value: string; label: string }[] };

export function useFilters(initial: Record<string, string>) {
  const [values, setValues] = useState(initial);
  const set = (name: string, value: string) => setValues((current) => ({ ...current, [name]: value }));
  return { values, set };
}

const control = "h-11 rounded-md border border-line-strong bg-surface px-3 text-sm text-ink";
const search = `${control} max-w-full placeholder:text-ink-muted`;

export function FilterBar({
  path,
  fields,
  initial,
  carry = [],
  submit,
}: {
  // Where the form submits, and the page the server renders it on.
  path: string;
  fields: FilterField[];
  // The values the URL already carries, so the form opens showing the filters in force.
  initial: Record<string, string | undefined>;
  // Filters the form does not show but must keep, e.g. the status a chip above it set.
  carry?: string[];
  submit: string;
}) {
  const start: Record<string, string> = {};
  for (const field of fields) start[field.name] = initial[field.name] ?? "";
  const { values, set } = useFilters(start);

  return (
    <form action={path} className="flex flex-wrap gap-2">
      {carry.map((name) =>
        initial[name] ? <input key={name} type="hidden" name={name} value={initial[name]} /> : null,
      )}
      {fields.map((field) =>
        field.kind === "search" ? (
          <input
            key={field.name}
            name={field.name}
            type="search"
            value={values[field.name]}
            onChange={(event) => set(field.name, event.target.value)}
            placeholder={field.placeholder}
            aria-label={field.label}
            className={`${search} ${field.width ?? "w-64"}`}
          />
        ) : (
          <select
            key={field.name}
            name={field.name}
            value={values[field.name]}
            onChange={(event) => set(field.name, event.target.value)}
            aria-label={field.label}
            className={control}
          >
            <option value="">{field.allLabel}</option>
            {field.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ),
      )}
      {/* A filter form saves nothing, so the footer has no refusal to show and its button is the submit. */}
      <FormFooter form={{ busy: false, failure: null, errors: {} }} submit={submit} variant="navy" className="contents" />
    </form>
  );
}
