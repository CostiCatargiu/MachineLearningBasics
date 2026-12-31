// Runs the steps of a ready-made example on a demo's own buttons and sliders, so the reader sees which control does what.
//
//   press Label          clicks a button            press Label x5    clicks it 5 times
//   set Label = 0.5      moves a slider, fills a text box or picks an option of a list
//   check Label          ticks a checkbox           uncheck Label     clears it
//   tap svg 0.3,0.5      clicks the first large picture, 30 % from its left and 50 % from its top
//   wait 800             waits, in milliseconds
//   begin Label          clicks a button that loads something, if it is still there, and waits until the demo says data-ready="true"
//
// A label matches the start of the control's visible text or aria-label.

import { isMotionPaused } from "@/lib/motion";

const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim().toLowerCase();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const shown = (e: Element) => e.getClientRects().length > 0;

function labelOf(e: Element): string[] {
  const own = clean(e.getAttribute("aria-label"));
  const wrap = e.closest("label");
  const id = e.id && e.ownerDocument.querySelector<HTMLElement>(`label[for="${CSS.escape(e.id)}"]`);
  return [own, clean(e instanceof HTMLInputElement || e instanceof HTMLSelectElement ? "" : (e as HTMLElement).innerText), clean(wrap?.innerText), clean(id ? id.innerText : "")].filter(Boolean);
}

function findControl(root: HTMLElement, selector: string, label: string): HTMLElement | null {
  const want = clean(label);
  const all = [...root.querySelectorAll<HTMLElement>(selector)].filter((e) => shown(e) && !e.closest("[data-demo-guide]"));
  return all.find((e) => labelOf(e).some((l) => l === want)) ?? all.find((e) => labelOf(e).some((l) => l.startsWith(want))) ?? null;
}

/** Waits up to 5 seconds for a control: some appear, or are enabled, only after an earlier step. */
async function control(root: HTMLElement, selector: string, label: string, alive: () => boolean) {
  for (let i = 0; i < 100 && alive(); i++) {
    const e = findControl(root, selector, label);
    if (e && !(e as HTMLButtonElement).disabled) return e;
    await sleep(50);
  }
  throw new Error(`no control "${label}"`);
}

function setValue(e: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement, value: string) {
  const proto = e instanceof HTMLSelectElement ? HTMLSelectElement.prototype : e instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  // React listens to the native events, and its own value setter hides changes, so the prototype's setter is used
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(e, value);
  e.dispatchEvent(new Event("input", { bubbles: true }));
  e.dispatchEvent(new Event("change", { bubbles: true }));
}

function flash(e: HTMLElement) {
  const target = e instanceof HTMLInputElement ? (e.closest("label") ?? e) : e;
  target.classList.add("guide-flash");
  setTimeout(() => target.classList.remove("guide-flash"), 1600);
}

export async function runSteps(root: HTMLElement, steps: string[], alive: () => boolean) {
  const calm = isMotionPaused();
  for (const step of steps) {
    if (!alive()) return;
    const [, verb, rest] = step.match(/^(\w+) (.*)$/) ?? [];
    if (verb === "wait") {
      await sleep(Number(rest));
    } else if (verb === "begin") {
      await sleep(150);
      const e = findControl(root, "button", rest);
      if (e) {
        flash(e);
        e.click();
      }
      // a slow connection may need a while for the first download
      for (let i = 0; i < 1200 && alive() && !root.querySelector('[data-ready="true"]'); i++) await sleep(100);
      if (!root.querySelector('[data-ready="true"]')) throw new Error(`"${rest}" did not finish`);
      await sleep(150);
    } else if (verb === "tap") {
      const [, tag, x, y] = rest.match(/^(\w+) ([\d.]+),([\d.]+)$/)!;
      const e = [...root.querySelectorAll<HTMLElement>(tag)].find((n) => n.getBoundingClientRect().width > 150);
      if (!e) throw new Error(`no ${tag}`);
      const r = e.getBoundingClientRect();
      const at = { bubbles: true, cancelable: true, clientX: r.left + Number(x) * r.width, clientY: r.top + Number(y) * r.height, pointerId: 1, isPrimary: true, button: 0 };
      // a made-up pointer cannot be captured, and capture is not needed for a single tap
      e.setPointerCapture = () => {};
      e.dispatchEvent(new PointerEvent("pointerdown", { ...at, buttons: 1 }));
      e.dispatchEvent(new PointerEvent("pointerup", at));
      e.dispatchEvent(new MouseEvent("click", at));
      await sleep(60);
    } else if (verb === "press") {
      const m = rest.match(/^(.*) x(\d+)$/);
      for (let i = 0; i < (m ? Number(m[2]) : 1) && alive(); i++) {
        const selector = 'button, [role="button"], summary';
        const again = i > 0 ? findControl(root, selector, m![1]) : null;
        // a run that has finished switches its Step button off: the example is done
        if (again && (again as HTMLButtonElement).disabled) break;
        const e = again ?? (await control(root, selector, m ? m[1] : rest, alive));
        if (i === 0) flash(e);
        // shapes in a picture have no click(), so the event is made by hand
        e.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
        await sleep(m ? 40 : 60);
      }
    } else if (verb === "check" || verb === "uncheck") {
      const e = (await control(root, 'input[type="checkbox"]', rest, alive)) as HTMLInputElement;
      flash(e);
      if (e.checked !== (verb === "check")) e.click();
      await sleep(60);
    } else if (verb === "set") {
      const at = rest.lastIndexOf(" = ");
      const value = rest.slice(at + 3);
      const e = (await control(root, 'input:not([type="checkbox"]), select, textarea', rest.slice(0, at), alive)) as HTMLInputElement | HTMLSelectElement;
      flash(e);
      if (e instanceof HTMLSelectElement) {
        const o = [...e.options].find((x) => clean(x.text).startsWith(clean(value)));
        setValue(e, o ? o.value : value);
      } else if (e.type === "range" && !calm) {
        // the slider travels, so you see what it changes on the way
        const from = Number(e.value);
        for (let i = 1; i <= 8 && alive(); i++) {
          setValue(e, i === 8 ? value : String(from + ((Number(value) - from) * i) / 8));
          await sleep(35);
        }
      } else setValue(e, value);
      await sleep(60);
    }
  }
}
