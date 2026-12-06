"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";

import { useForm, type Values } from "@/components/form";
import * as rules from "@/lib/rules";

// The verify search. It stays a plain GET: the answer is a page, not a message, so the form navigates rather than
// fetching. What it gains is the same treatment as every other form on the site: a note under each input before
// anything is typed, and a refusal under the field it belongs to instead of the browser's own bubble in its own
// language. Both fields are required, which is exactly the condition the page itself checks before it searches.
export function VerifySearch({ serial, firstName }: { serial: string; firstName: string }) {
  const router = useRouter();

  const form = useForm<unknown>({
    fields: ["serial", "firstName"],
    check: (values: Values) => ({
      serial: rules.required(values.serial),
      firstName: rules.required(values.firstName),
    }),
    success: null,
  });

  return (
    <form
      onSubmit={form.handle(async (values) => {
        const query = new URLSearchParams({ serial: values.serial.trim(), firstName: values.firstName.trim() });
        router.push(`/verify?${query.toString()}`);
        return null;
      })}
      className="flex flex-col gap-3 sm:flex-row sm:items-start"
      noValidate
    >
      <div className="flex-1 space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-[#c4854a]" aria-hidden />
          <input
            type="text"
            defaultValue={serial}
            placeholder="Certificate No. | رقم الشهادة"
            aria-label="Certificate number"
            aria-invalid={form.errors.serial ? true : undefined}
            aria-describedby={form.errors.serial ? "f-serial-error" : "f-serial-hint"}
            name="serial"
            onBlur={form.field("serial").onBlur}
            className="w-full rounded-2xl border border-white/15 bg-white/5 py-4 ps-12 pe-5 text-base text-white placeholder:text-slate-500 focus:border-[#c4854a]/60 focus:outline-none"
          />
        </div>
        {form.errors.serial ? (
          <p id="f-serial-error" role="alert" className="text-xs text-red-300">{form.errors.serial}</p>
        ) : (
          <p id="f-serial-hint" className="text-xs text-slate-400">
            The number printed on the certificate. | الرقم المطبوع على الشهادة.
          </p>
        )}
      </div>

      <div className="flex-1 space-y-2">
        <input
          type="text"
          defaultValue={firstName}
          placeholder="First name | الاسم الأول"
          aria-label="Holder first name"
          aria-invalid={form.errors.firstName ? true : undefined}
          aria-describedby={form.errors.firstName ? "f-firstName-error" : "f-firstName-hint"}
          name="firstName"
          onBlur={form.field("firstName").onBlur}
          className="w-full rounded-2xl border border-white/15 bg-white/5 px-5 py-4 text-base text-white placeholder:text-slate-500 focus:border-[#c4854a]/60 focus:outline-none"
        />
        {form.errors.firstName ? (
          <p id="f-firstName-error" role="alert" className="text-xs text-red-300">{form.errors.firstName}</p>
        ) : (
          <p id="f-firstName-hint" className="text-xs text-slate-400">
            As printed on the certificate. | زي ما هو مطبوع على الشهادة.
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={form.busy}
        className="rounded-2xl bg-gradient-to-r from-[#9a6c3a] via-[#c4854a] to-[#ebd190] px-6 py-4 text-base font-bold text-[#0c1a33] transition hover:opacity-90 disabled:opacity-60"
      >
        Verify | تحقق
      </button>
    </form>
  );
}
