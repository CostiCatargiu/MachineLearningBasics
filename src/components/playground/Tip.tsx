"use client";

import { Children, cloneElement, isValidElement, useEffect, useId, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import type { FocusEvent, KeyboardEvent, PointerEvent, ReactElement, ReactNode, SyntheticEvent } from "react";
import { createPortal } from "react-dom";

/*
 * One shared store says which tip is open, so only one is visible at a time. Each Tip subscribes with
 * a boolean snapshot ("am I open?"), so opening a tip re-renders two tips, not all of them.
 */
type Active = { id: string; el: HTMLElement } | null;
let active: Active = null;
const listeners = new Set<() => void>();
let autoHide: ReturnType<typeof setTimeout> | undefined;
// The hover delay and the long press: only one control can be pending at a time.
let pending: ReturnType<typeof setTimeout> | undefined;
let pendingId = "";

function setActive(next: Active) {
  if (active?.id === next?.id && active?.el === next?.el) return;
  active = next;
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
function open(id: string, el: HTMLElement, hideAfter?: number) {
  clearTimeout(pending);
  clearTimeout(autoHide);
  setActive({ id, el });
  if (hideAfter) autoHide = setTimeout(() => close(id), hideAfter);
}
function openLater(id: string, el: HTMLElement, delay: number) {
  clearTimeout(pending);
  pendingId = id;
  pending = setTimeout(() => open(id, el), delay);
}
function close(id?: string) {
  // a control closing must not cancel the hover timer of the next control
  if (!id || pendingId === id) clearTimeout(pending);
  if (id && active?.id !== id) return;
  clearTimeout(autoHide);
  setActive(null);
}
const noop = () => () => {};

const HOVER_DELAY = 300;
const LONG_PRESS = 450;
const TOUCH_SHOW = 2500;
const GAP = 6;
const EDGE = 6;

type Handlers = {
  onPointerEnter?: (e: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (e: PointerEvent<HTMLElement>) => void;
  onPointerDown?: (e: PointerEvent<HTMLElement>) => void;
  onPointerUp?: (e: PointerEvent<HTMLElement>) => void;
  onPointerCancel?: (e: PointerEvent<HTMLElement>) => void;
  onFocus?: (e: FocusEvent<HTMLElement>) => void;
  onBlur?: (e: FocusEvent<HTMLElement>) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void;
  "aria-describedby"?: string;
};

function chain<E extends SyntheticEvent>(a: ((e: E) => void) | undefined, b: (e: E) => void) {
  return (e: E) => {
    a?.(e);
    b(e);
  };
}

/**
 * A short hint for one control. It shows after a short hover, on keyboard focus, on a tap (without
 * blocking the tap's action) and on a long press. Escape, blur and leaving the control hide it.
 * The child is cloned to add the handlers and aria-describedby; pass `wrap` when the child is a
 * component that does not pass those props on, and the tip uses a wrapper span instead.
 */
export function Tip({ text, children, wrap = false, className = "inline-flex max-w-full" }: { text: string; children: ReactNode; wrap?: boolean; className?: string }) {
  const id = useId();
  const tipId = `tip${id.replace(/:/g, "")}`;
  const isOpen = useSyncExternalStore(
    subscribe,
    () => active?.id === tipId,
    () => false,
  );
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const bubble = useRef<HTMLDivElement>(null);
  const wrapper = useRef<HTMLSpanElement>(null);

  // Place the open tip above its control, below when there is no room, clamped to the viewport.
  useLayoutEffect(() => {
    if (!isOpen) return;
    const place = () => {
      const b = bubble.current;
      const el = active?.el;
      if (!b || !el) return;
      if (!el.isConnected) return close(tipId);
      const r = el.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const w = b.offsetWidth;
      const h = b.offsetHeight;
      let top = r.top - h - GAP;
      if (top < EDGE) top = Math.min(r.bottom + GAP, vh - h - EDGE);
      const left = Math.max(EDGE, Math.min(r.left + r.width / 2 - w / 2, vw - w - EDGE));
      b.style.top = `${Math.max(EDGE, top)}px`;
      b.style.left = `${left}px`;
      b.style.visibility = "visible";
    };
    place();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") close(tipId);
    };
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, tipId]);

  useEffect(
    () => () => close(tipId),
    [tipId],
  );

  // In wrapper mode, the controls inside the span (one control, or the cells of a grid) carry aria-describedby.
  useEffect(() => {
    if (!wrap && isValidElement(children)) return;
    const targets = [...(wrapper.current?.querySelectorAll<HTMLElement>("button, input, select, textarea, a[href], [tabindex]") ?? [])];
    for (const t of targets) {
      const ids = new Set((t.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean));
      ids.add(tipId);
      t.setAttribute("aria-describedby", [...ids].join(" "));
    }
    return () => {
      for (const t of targets) {
        const rest = (t.getAttribute("aria-describedby") ?? "").split(/\s+/).filter((x) => x && x !== tipId);
        if (rest.length) t.setAttribute("aria-describedby", rest.join(" "));
        else t.removeAttribute("aria-describedby");
      }
    };
  });

  const handlers: Required<Omit<Handlers, "aria-describedby">> = {
    onPointerEnter: (e) => {
      if (e.pointerType !== "touch") openLater(tipId, e.currentTarget, HOVER_DELAY);
    },
    onPointerLeave: (e) => {
      if (e.pointerType !== "touch") close(tipId);
    },
    onPointerDown: (e) => {
      // A mouse click means the reader is using the control: hide the hint. A touch starts a long press.
      if (e.pointerType === "touch") openLater(tipId, e.currentTarget, LONG_PRESS);
      else close(tipId);
    },
    onPointerUp: (e) => {
      // A tap or the end of a long press: the action runs as usual and the hint stays briefly.
      if (e.pointerType === "touch") open(tipId, e.currentTarget, TOUCH_SHOW);
    },
    // The finger started scrolling the page.
    onPointerCancel: () => close(tipId),
    onFocus: (e) => {
      const target = e.target as HTMLElement;
      if (target.matches?.(":focus-visible")) open(tipId, e.currentTarget);
    },
    onBlur: (e) => {
      const next = e.relatedTarget as Node | null;
      if (next && e.currentTarget.contains(next)) return;
      close(tipId);
    },
    onKeyDown: (e) => {
      if (e.key === "Escape") close(tipId);
    },
  };

  const tooltip = mounted
    ? createPortal(
        <div
          ref={bubble}
          id={tipId}
          role="tooltip"
          hidden={!isOpen}
          style={{ visibility: "hidden", top: 0, left: 0 }}
          className="pointer-events-none fixed z-[200] max-w-[min(18rem,calc(100vw-12px))] rounded-md border border-border bg-panel px-2 py-1 text-left text-xs leading-snug font-normal text-foreground shadow-lg shadow-black/25"
          data-tip-bubble
        >
          {text.charAt(0).toUpperCase() + text.slice(1)}
        </div>,
        document.body,
      )
    : null;

  if (!wrap && isValidElement(children) && Children.count(children) === 1) {
    const child = children as ReactElement<Handlers>;
    const p = child.props;
    const describedBy = [p["aria-describedby"], tipId].filter(Boolean).join(" ");
    return (
      <>
        {cloneElement(child, {
          onPointerEnter: chain(p.onPointerEnter, handlers.onPointerEnter),
          onPointerLeave: chain(p.onPointerLeave, handlers.onPointerLeave),
          onPointerDown: chain(p.onPointerDown, handlers.onPointerDown),
          onPointerUp: chain(p.onPointerUp, handlers.onPointerUp),
          onPointerCancel: chain(p.onPointerCancel, handlers.onPointerCancel),
          onFocus: chain(p.onFocus, handlers.onFocus),
          onBlur: chain(p.onBlur, handlers.onBlur),
          onKeyDown: chain(p.onKeyDown, handlers.onKeyDown),
          "aria-describedby": describedBy,
        })}
        {tooltip}
      </>
    );
  }

  return (
    <span ref={wrapper} className={className} data-tip-wrap {...handlers}>
      {children}
      {tooltip}
    </span>
  );
}
