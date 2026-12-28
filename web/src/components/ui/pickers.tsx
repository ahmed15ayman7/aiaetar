"use client";

import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { addDays, addMonths, isDate, monthDays, today, weekday } from "@/lib/calendar";

// The same file as admin/src/components/pickers.tsx: the two apps share no code, so a fix in one goes into the other.
// Every <select> and every <input data-date> in the app opens the institute's own list or calendar, not the system's.
// The control itself stays a real one, so forms, drafts, validation and labels work on it as they always did: this
// only takes over opening it, and a choice reaches it as an ordinary input and change event.
type Control = HTMLSelectElement | HTMLInputElement;
const PICKABLE = "select:not([multiple]), input[data-date]";
const POPUP = "#picker-popup";

const isSelect = (control: Control): control is HTMLSelectElement => control.tagName === "SELECT";
const closest = (target: EventTarget | null, selector: string) => (target instanceof Element ? target.closest(selector) : null);

// Forms check a field when the focus leaves it. After a choice that is now: an error cleared later would move the submit
// button from under the click that sends the form.
const checked = (control: Control) => control.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));

// Past React's own setter, which would otherwise take the new value for one it already knows.
function setValue(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  checked(input);
}

function setOption(select: HTMLSelectElement, index: number) {
  if (select.selectedIndex === index) return;
  select.selectedIndex = index;
  select.dispatchEvent(new Event("input", { bubbles: true }));
  select.dispatchEvent(new Event("change", { bubbles: true }));
  checked(select);
}

export function Pickers() {
  const [open, setOpen] = useState<{ control: Control; touch: boolean } | null>(null);
  const lastDate = useRef(new WeakMap<Element, string>());

  function close(refocus: boolean) {
    if (!open) return;
    const { control, touch } = open;
    setOpen(null);
    if (refocus && !touch) control.focus({ preventScroll: true });
    // The focus never came back to the control (a tap, or a click elsewhere from the search box), so the form is told
    // it left: that is when a field is checked.
    if (document.activeElement !== control) checked(control);
  }

  const onMouseDown = useEffectEvent((event: MouseEvent) => {
    // A click in the popup keeps the focus where it is, except in its search box.
    if (closest(event.target, POPUP)) return void (closest(event.target, "input") ?? event.preventDefault());
    const control = closest(event.target, PICKABLE) as Control | null;
    if (!control || event.button !== 0 || control.disabled) return close(false);
    if (isSelect(control)) {
      event.preventDefault();
      if (open?.control === control) return close(true);
      close(false);
      control.focus({ preventScroll: true });
    } else if (open?.control === control) return;
    else close(false);
    setOpen({ control, touch: false });
  });

  // A tap opens the popup without focusing the control: the focus is what brings up a phone's own picker or keyboard.
  const moved = useRef(false);
  const onTouchEnd = useEffectEvent((event: TouchEvent) => {
    if (moved.current || closest(event.target, POPUP)) return;
    const label = closest(event.target, "label") as HTMLLabelElement | null;
    const control = (closest(event.target, PICKABLE) ?? (label?.control?.matches(PICKABLE) ? label.control : null)) as Control | null;
    if (!control || control.disabled) return;
    event.preventDefault();
    if (open?.control === control) return close(true);
    close(false);
    setOpen({ control, touch: true });
  });

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (open && (event.target === open.control || closest(event.target, POPUP))) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        return close(true);
      }
      if (event.key === "Tab") return close(true);
      return;
    }
    const control = (event.target instanceof Element && event.target.matches(PICKABLE) ? event.target : null) as Control | null;
    if (!control || control.disabled || event.ctrlKey || event.metaKey) return;
    const opens = isSelect(control) ? ["Enter", " ", "ArrowDown", "ArrowUp", "F4"] : ["ArrowDown", "F4"];
    if (!opens.includes(event.key)) return;
    event.preventDefault();
    setOpen({ control, touch: false });
  });

  const onFocusOut = useEffectEvent((event: FocusEvent) => {
    // Into the popup's search box and back is not leaving the field.
    if (closest(event.relatedTarget, POPUP) || (open && closest(event.target, POPUP))) return event.stopPropagation();
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.matches("[data-date]")) return;
    if (input.value && !isDate(input.value)) setValue(input, lastDate.current.get(input) ?? "");
  });

  useEffect(() => {
    // On window, so these run before React hears the event at the document.
    const start = () => { moved.current = false; };
    const move = () => { moved.current = true; };
    // A half-typed date is nobody's value yet: the form hears of it once it is a whole day.
    const input = (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement) || !target.matches("[data-date]")) return;
      if (target.value && !isDate(target.value)) event.stopImmediatePropagation();
      else lastDate.current.set(target, target.value);
    };
    const focusIn = (event: FocusEvent) => {
      const target = event.target;
      if (target instanceof HTMLInputElement && target.matches("[data-date]") && (!target.value || isDate(target.value))) lastDate.current.set(target, target.value);
    };
    const mouseDown = (event: MouseEvent) => onMouseDown(event);
    const touchEnd = (event: TouchEvent) => onTouchEnd(event);
    const keyDown = (event: KeyboardEvent) => onKeyDown(event);
    const focusOut = (event: FocusEvent) => onFocusOut(event);
    window.addEventListener("mousedown", mouseDown, true);
    window.addEventListener("touchstart", start, { capture: true, passive: true });
    window.addEventListener("touchmove", move, { capture: true, passive: true });
    window.addEventListener("touchend", touchEnd, { capture: true, passive: false });
    window.addEventListener("keydown", keyDown, true);
    window.addEventListener("focusin", focusIn, true);
    window.addEventListener("focusout", focusOut, true);
    window.addEventListener("input", input, true);
    return () => {
      window.removeEventListener("mousedown", mouseDown, true);
      window.removeEventListener("touchstart", start, true);
      window.removeEventListener("touchmove", move, true);
      window.removeEventListener("touchend", touchEnd, true);
      window.removeEventListener("keydown", keyDown, true);
      window.removeEventListener("focusin", focusIn, true);
      window.removeEventListener("focusout", focusOut, true);
      window.removeEventListener("input", input, true);
    };
  }, []);

  if (!open) return null;
  const { control, touch } = open;
  // Inside an open dialog the rest of the page is inert, so the popup lives in the dialog with its field.
  return createPortal(
    isSelect(control)
      ? <OptionList key={control.name} control={control} touch={touch} close={close} />
      : <Calendar key={control.name} control={control} close={close} />,
    control.closest("dialog") ?? document.body,
  );
}

type PopupProps = { close: (refocus: boolean) => void };

// Beside its field, inside the window, above it when there is no room below, and following it on scroll.
function usePopup(control: Control, close: (refocus: boolean) => void, active: string | undefined, onKey: (event: KeyboardEvent) => void) {
  const popup = useRef<HTMLDivElement>(null);
  const gone = useEffectEvent(() => close(false));
  const key = useEffectEvent(onKey);

  useEffect(() => {
    const listen = (event: KeyboardEvent) => { if (event.target === control || closest(event.target, POPUP)) key(event); };
    window.addEventListener("keydown", listen, true);
    return () => window.removeEventListener("keydown", listen, true);
  }, [control]);

  useLayoutEffect(() => {
    const element = popup.current!;
    element.showPopover?.();
    function place() {
      const field = control.getBoundingClientRect();
      if (!control.isConnected || field.bottom < 0 || field.top > innerHeight) return gone();
      const date = !isSelect(control);
      element.style.width = `${Math.min(innerWidth - 16, date ? 308 : Math.max(field.width, 200))}px`;
      const { offsetWidth: width, offsetHeight: height } = element;
      const up = innerHeight - field.bottom < height + 14 && field.top > innerHeight - field.bottom;
      const start = document.documentElement.dir === "rtl" ? field.right - width : field.left;
      element.classList.toggle("up", up);
      element.style.left = `${Math.max(8, Math.min(start, innerWidth - width - 8))}px`;
      element.style.top = `${Math.max(8, Math.min(up ? field.top - height - 6 : field.bottom + 6, innerHeight - height - 8))}px`;
    }
    place();
    const follow = (event: Event) => { if (!closest(event.target, POPUP)) place(); };
    const size = new ResizeObserver(place);
    size.observe(element);
    if (control.form) size.observe(control.form); // an error that appears above moves the field
    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", place);
    window.addEventListener("popstate", gone);
    return () => {
      size.disconnect();
      window.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", place);
      window.removeEventListener("popstate", gone);
    };
  }, [control]);

  useEffect(() => {
    control.setAttribute("aria-expanded", "true");
    if (active) control.setAttribute("aria-activedescendant", active);
    document.getElementById(active ?? "")?.scrollIntoView({ block: "nearest" });
    return () => {
      control.setAttribute("aria-expanded", "false");
      control.removeAttribute("aria-activedescendant");
    };
  }, [control, active]);

  return popup;
}

const plain = (text: string) => text.toLowerCase().replace(/[\u064b-\u0652]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");

function OptionList({ control, touch, close }: PopupProps & { control: HTMLSelectElement; touch: boolean }) {
  const t = useTranslations("picker");
  const [query, setQuery] = useState("");
  const [options] = useState(() => [...control.options].map((o, index) => ({ index, label: o.text, disabled: o.disabled, font: o.style.fontFamily, swatch: o.dataset.swatch })));
  const shown = options.filter((o) => plain(o.label).includes(plain(query)));
  const [active, setActive] = useState(control.selectedIndex);
  const popup = usePopup(control, close, active < 0 ? undefined : `picker-o-${active}`, onKey);
  const typed = useRef({ text: "", at: 0 });
  const searchable = options.length > 8;

  function choose(index: number) {
    if (options[index]?.disabled) return;
    setOption(control, index);
    close(true);
  }

  function onKey(event: KeyboardEvent) {
    const searching = closest(event.target, "input");
    const free = shown.filter((o) => !o.disabled);
    const at = free.findIndex((o) => o.index === active);
    const go = (i: number) => { if (free.length) setActive(free[Math.max(0, Math.min(i, free.length - 1))]!.index); };
    if (event.key === "ArrowDown") go(at + 1);
    else if (event.key === "ArrowUp") go(at < 0 ? free.length - 1 : at - 1);
    else if (event.key === "Home" && !searching) go(0);
    else if (event.key === "End" && !searching) go(free.length - 1);
    else if (event.key === "Enter" || (event.key === " " && !searching)) { if (at >= 0) choose(active); }
    else if (!searching && event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      typed.current = { text: (event.timeStamp - typed.current.at < 700 ? typed.current.text : "") + event.key, at: event.timeStamp };
      const found = free.find((o) => plain(o.label).startsWith(plain(typed.current.text)));
      if (found) setActive(found.index);
    } else return;
    event.preventDefault();
  }

  return (
    <div ref={popup} popover="manual" id="picker-popup" dir={document.documentElement.dir} className="ai-sel-pop">
      {searchable ? (
        <div className="ai-sel-q">
          <Search className="ai-icon" aria-hidden />
          {/* A phone's keyboard would cover the list, so there it waits for a tap. */}
          <input className="ai-sel-qi" autoFocus={!touch} value={query} placeholder={t("search")} aria-label={t("search")}
            role="combobox" aria-expanded aria-controls="picker-list" aria-activedescendant={active < 0 ? undefined : `picker-o-${active}`}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(options.find((o) => !o.disabled && plain(o.label).includes(plain(e.target.value)))?.index ?? -1);
            }} />
        </div>
      ) : null}
      <ul id="picker-list" role="listbox" aria-label={(control.labels?.[0]?.querySelector(".ai-field-label") ?? control.labels?.[0])?.textContent ?? control.getAttribute("aria-label") ?? t("choose")} className="ai-sel-list">
        {shown.map((o) => (
          <li key={o.index} id={`picker-o-${o.index}`} role="option" aria-selected={o.index === control.selectedIndex} aria-disabled={o.disabled || undefined}
            className={`ai-sel-o${o.index === control.selectedIndex ? " sel" : ""}${o.index === active ? " act" : ""}${o.disabled ? " dis" : ""}`}
            onMouseMove={() => { if (!o.disabled && active !== o.index) setActive(o.index); }} onClick={() => choose(o.index)}>
            {o.swatch ? <i className="ai-sel-sw" style={{ background: o.swatch }} /> : null}
            <span className="ai-sel-ot" style={{ fontFamily: o.font }}>{o.label}</span>
            {o.index === control.selectedIndex ? <Check className="ai-sel-ck" aria-hidden /> : null}
          </li>
        ))}
      </ul>
      {shown.length ? null : <div className="ai-sel-empty" role="status">{t("none")}</div>}
    </div>
  );
}

function Calendar({ control, close }: PopupProps & { control: HTMLInputElement }) {
  const t = useTranslations("picker");
  const locale = useLocale();
  const chosen = isDate(control.value) ? control.value : null;
  const [cursor, setCursor] = useState(chosen ?? today());
  const [months, setMonths] = useState(false);
  const popup = usePopup(control, close, months ? undefined : `picker-d-${cursor}`, onKey);
  const { min, max } = control;
  const outside = (iso: string) => Boolean((min && iso < min) || (max && iso > max));
  const name = (iso: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

  function choose(iso: string) {
    if (iso && outside(iso)) return;
    setValue(control, iso);
    close(true);
  }

  function onKey(event: KeyboardEvent) {
    const forward = document.documentElement.dir === "rtl" ? "ArrowLeft" : "ArrowRight";
    const step = months ? { side: (n: number) => addMonths(cursor, n), row: (n: number) => addMonths(cursor, 3 * n) } : { side: (n: number) => addDays(cursor, n), row: (n: number) => addDays(cursor, 7 * n) };
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") setCursor(step.side(event.key === forward ? 1 : -1));
    else if (event.key === "ArrowDown" || event.key === "ArrowUp") setCursor(step.row(event.key === "ArrowDown" ? 1 : -1));
    else if (event.key === "PageDown" || event.key === "PageUp") setCursor(addMonths(cursor, (event.key === "PageDown" ? 1 : -1) * (event.shiftKey ? 12 : 1)));
    else if (event.key === "Home") setCursor(addDays(cursor, -weekday(cursor)));
    else if (event.key === "End") setCursor(addDays(cursor, 6 - weekday(cursor)));
    else if (event.key === "Enter") { if (months) setMonths(false); else choose(cursor); }
    else {
      // Typing the date goes on in the field.
      if (event.key.length === 1 || event.key === "Backspace") close(true);
      return;
    }
    event.preventDefault();
  }

  const days = monthDays(cursor);
  const move = (n: number) => setCursor(addMonths(cursor, months ? 12 * n : n));
  const nav = (n: number) => {
    const Icon = (document.documentElement.dir === "rtl") === (n > 0) ? ChevronLeft : ChevronRight;
    return <button type="button" tabIndex={-1} className="ai-dp-nav" aria-label={t(`${n > 0 ? "next" : "previous"}${months ? "Year" : "Month"}`)} onClick={() => move(n)}><Icon className="ai-icon" aria-hidden /></button>;
  };

  return (
    <div ref={popup} popover="manual" id="picker-popup" role="dialog" aria-label={t("calendar")} dir={document.documentElement.dir} className="ai-dp-pop">
      <div className="ai-dp-head">
        {nav(-1)}
        <button type="button" tabIndex={-1} className="ai-dp-title" aria-expanded={months} onClick={() => setMonths(!months)}>
          {name(cursor, months ? { year: "numeric" } : { month: "long", year: "numeric" })}
          <ChevronDown className="ai-icon" aria-hidden />
        </button>
        {nav(1)}
      </div>
      {months ? (
        <div className="ai-dp-months"><div className="ai-dp-mrow">
          {Array.from({ length: 12 }, (_, i) => `${cursor.slice(0, 5)}${String(i + 1).padStart(2, "0")}-01`).map((first) => (
            <button key={first} type="button" tabIndex={-1} className={`ai-dp-m${first.slice(0, 7) === cursor.slice(0, 7) ? " sel" : ""}`}
              onClick={() => { setCursor(addMonths(cursor, Number(first.slice(5, 7)) - Number(cursor.slice(5, 7)))); setMonths(false); }}>
              {name(first, { month: "long" })}
            </button>
          ))}
        </div></div>
      ) : (
        <div className="ai-dp-grid">
          <div className="ai-dp-row ai-dp-wk" aria-hidden>
            {days.slice(0, 7).map((d) => <span key={d}>{name(d, { weekday: locale === "ar" ? "narrow" : "short" }).slice(0, 2)}</span>)}
          </div>
          <div className="ai-dp-row">
            {days.map((d) => (
              <button key={d} id={`picker-d-${d}`} type="button" tabIndex={-1} disabled={outside(d)} aria-label={name(d, { dateStyle: "full" })} aria-pressed={d === chosen}
                className={`ai-dp-d${d.slice(0, 7) === cursor.slice(0, 7) ? "" : " out"}${d === today() ? " today" : ""}${d === chosen ? " sel" : ""}${d === cursor ? " act" : ""}`}
                onClick={() => choose(d)}>
                {Number(d.slice(8))}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="ai-dp-foot">
        <button type="button" tabIndex={-1} className="ai-dp-link" disabled={outside(today())} onClick={() => choose(today())}><CalendarDays className="ai-icon" aria-hidden /> {t("today")}</button>
        {chosen && !control.required ? <button type="button" tabIndex={-1} className="ai-dp-link muted" onClick={() => choose("")}>{t("clear")}</button> : null}
      </div>
    </div>
  );
}
