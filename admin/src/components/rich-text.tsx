"use client";

import { useEffect, useId, useRef, type FocusEvent, type FormEvent, type Ref } from "react";
import { useTranslations } from "next-intl";
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered,
  Pilcrow, RemoveFormatting, Underline, type LucideIcon,
} from "lucide-react";

type Wiring = {
  name: string;
  error?: string;
  onBlur: (event: FocusEvent<HTMLTextAreaElement>) => void;
  onInput: (event: FormEvent<HTMLTextAreaElement>) => void;
  ref: Ref<HTMLTextAreaElement>;
  id?: string;
};

const FONTS = ["Tajawal", "Cairo", "Amiri", "Arial", "Georgia", "Times New Roman", "Courier New"];
// execCommand's sizes 1-7, written as CSS keywords (x-small ... xxx-large) once styleWithCSS is on.
const SIZES = [2, 3, 4, 5, 6, 7];

// What the author may write and mark with; saved in the article itself, so these are values and not theme tokens.
const INKS = { black: "#000000", navy: "#0c2c59", gold: "#9a6c3a", red: "#b42318", green: "#1f6b47", blue: "#1d4ed8", gray: "#5a6470" };
const MARKS = { yellow: "#ffff00", lightGreen: "#c6f6d5", lightBlue: "#bfdbfe", pink: "#fbcfe8", none: "#ffffff" };

// The article body as a page, not as HTML: the toolbar styles the selection and the result goes into a hidden textarea,
// so the form's draft, auto save and blur work as they do for any field. Both the BFF and the API clean what is saved
// to the same short list of tags and text styles, so pasting from Word keeps the words and loses the rest.
export function RichText({ label, hint, dir, defaultValue, ...field }: Wiring & { label: string; hint?: string; dir?: "rtl" | "ltr"; defaultValue: string }) {
  const t = useTranslations("richText");
  const editor = useRef<HTMLDivElement>(null);
  const store = useRef<HTMLTextAreaElement | null>(null);
  const labelId = useId();
  const noteId = `${labelId}-note`;

  // The form's ref may already have put a saved draft into the textarea; the page shows whatever it holds.
  useEffect(() => {
    const textarea = store.current;
    const show = () => { if (editor.current && textarea) editor.current.innerHTML = textarea.value; };
    show();
    textarea?.addEventListener("draftdiscarded", show);
    return () => textarea?.removeEventListener("draftdiscarded", show);
  }, []);

  // React hears a native event on the textarea as its onInput/onBlur, so the form sees an ordinary field change.
  function sync() {
    if (!editor.current || !store.current) return;
    store.current.value = editor.current.innerHTML;
    store.current.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function run(command: string, value?: string) {
    editor.current?.focus();
    document.execCommand("styleWithCSS", false, "true");
    document.execCommand(command, false, value);
    sync();
  }

  function link() {
    const url = window.prompt(t("linkPrompt"), "https://");
    if (url && /^(https?:|mailto:)/i.test(url)) run("createLink", url);
  }

  const button = (Icon: LucideIcon, title: string, action: () => void) => (
    <button key={title} type="button" className="ai-btn ai-btn-ghost ai-btn-sm" title={title} aria-label={title}
      // Keeps the selection in the page: a click would otherwise move the focus to the button first.
      onMouseDown={(e) => e.preventDefault()} onClick={action}>
      <Icon size={16} aria-hidden />
    </button>
  );

  return (
    <div className="ai-field">
      <span id={labelId} className="ai-field-label">{label}</span>
      <div role="toolbar" aria-labelledby={labelId} className="flex flex-wrap items-center gap-1">
        {button(Bold, t("bold"), () => run("bold"))}
        {button(Italic, t("italic"), () => run("italic"))}
        {button(Underline, t("underline"), () => run("underline"))}
        {button(Heading2, t("heading"), () => run("formatBlock", "h2"))}
        {button(Heading3, t("subheading"), () => run("formatBlock", "h3"))}
        {button(Pilcrow, t("paragraph"), () => run("formatBlock", "p"))}
        {button(List, t("bullets"), () => run("insertUnorderedList"))}
        {button(ListOrdered, t("numbers"), () => run("insertOrderedList"))}
        {button(AlignRight, t("alignRight"), () => run("justifyRight"))}
        {button(AlignCenter, t("alignCenter"), () => run("justifyCenter"))}
        {button(AlignLeft, t("alignLeft"), () => run("justifyLeft"))}
        {button(AlignJustify, t("justify"), () => run("justifyFull"))}
        {button(Link2, t("link"), link)}
        {button(RemoveFormatting, t("clear"), () => run("removeFormat"))}
        <select className="ai-select" style={{ inlineSize: "auto" }} aria-label={t("font")} defaultValue=""
          onChange={(e) => { if (e.target.value) run("fontName", e.target.value); e.target.value = ""; }}>
          <option value="">{t("font")}</option>
          {FONTS.map((f) => <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>)}
        </select>
        <select className="ai-select" style={{ inlineSize: "auto" }} aria-label={t("size")} defaultValue=""
          onChange={(e) => { if (e.target.value) run("fontSize", e.target.value); e.target.value = ""; }}>
          <option value="">{t("size")}</option>
          {SIZES.map((s) => <option key={s} value={s}>{t(`sizes.${s}`)}</option>)}
        </select>
        {([["color", "foreColor", INKS], ["highlight", "hiliteColor", MARKS]] as const).map(([key, command, colors]) => (
          <select key={key} className="ai-select" style={{ inlineSize: "auto" }} aria-label={t(key)} defaultValue=""
            onChange={(e) => { if (e.target.value) run(command, e.target.value); e.target.value = ""; }}>
            <option value="">{t(key)}</option>
            {Object.entries(colors).map(([name, value]) => <option key={name} value={value} data-swatch={value}>{t(`colors.${name}`)}</option>)}
          </select>
        ))}
      </div>
      {/* The error colour belongs to the page and its note, not to the toolbar's selects. */}
      <div className={field.error ? "ai-field-error contents" : "contents"}>
      <div
        ref={editor}
        id={field.id ?? `f-${field.name}`}
        role="textbox"
        aria-multiline
        aria-labelledby={labelId}
        aria-describedby={hint || field.error ? noteId : undefined}
        aria-invalid={field.error ? true : undefined}
        contentEditable
        suppressContentEditableWarning
        dir={dir}
        className="ai-textarea rich-body min-h-60 overflow-auto"
        onInput={sync}
        onBlur={() => store.current?.dispatchEvent(new FocusEvent("focusout", { bubbles: true }))}
      />
      <textarea
        hidden
        name={field.name}
        defaultValue={defaultValue}
        onInput={field.onInput}
        onBlur={field.onBlur}
        ref={(el) => {
          store.current = el;
          if (typeof field.ref === "function") field.ref(el);
        }}
      />
      {field.error || hint ? <span id={noteId} className="ai-field-hint">{field.error ?? hint}</span> : null}
      </div>
    </div>
  );
}
