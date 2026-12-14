import type { Dispatch, SetStateAction } from 'react';
import { useDesignStore } from '@/lib/studio/store';
import { waitFor, waitForStableBox } from './geometry';
import type { Cue } from './TourOverlay';

export class DemoAborted extends Error {}
export type StepCue = Cue & { stepId: string };
type DesignState = ReturnType<typeof useDesignStore.getState>;

export function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new DemoAborted());
    const onAbort = () => {
      window.clearTimeout(id);
      reject(new DemoAborted());
    };
    const id = window.setTimeout(() => resolve(), ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

const frames = (n: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    let i = 0;
    const f = () => (signal.aborted || ++i >= n ? resolve() : requestAnimationFrame(f));
    requestAnimationFrame(f);
  });

export function setNativeValue(
  el: HTMLInputElement | HTMLTextAreaElement,
  value: string,
) {
  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

export async function typeInto(
  el: HTMLInputElement | HTMLTextAreaElement,
  text: string,
  signal: AbortSignal,
  ms = 55,
) {
  for (let i = 1; i <= text.length; i++) {
    setNativeValue(el, text.slice(0, i));
    await sleep(ms, signal);
  }
}

export type DemoApi = {
  signal: AbortSignal;
  sleep: (ms: number) => Promise<void>;
  $: <T extends Element = HTMLElement>(sel: string) => T | null;
  waitFor: <T extends Element = HTMLElement>(sel: string, timeout?: number) => Promise<T | null>;
  settle: (sel?: string, extraMs?: number) => Promise<void>;
  cue: (selector: string, label: string) => void;
  cueEl: (el: Element, label: string) => void;
  clearCue: () => void;
  retarget: (selector: string | null) => void;
  mutated: () => void;
  click: (el: Element | null | undefined) => void;
  type: (el: HTMLInputElement | HTMLTextAreaElement, text: string) => Promise<void>;
  store: () => DesignState;
};

export type DemoFn = (d: DemoApi) => Promise<void>;

export function createDemoApi(o: {
  signal: AbortSignal;
  stepId: string;
  setCue: Dispatch<SetStateAction<StepCue | null>>;
  setOverride: (selector: string | null) => void;
  markDoc: () => void;
}): DemoApi {
  const { signal, stepId } = o;
  let n = 0;
  const untag = () =>
    document.querySelectorAll('[data-tour-cue]').forEach((el) =>
      el.removeAttribute('data-tour-cue'),
    );
  return {
    signal,
    sleep: (ms) => sleep(ms, signal),
    $: <T extends Element = HTMLElement>(sel: string) =>
      document.querySelector<T>(sel),
    waitFor: (sel, timeout = 1200) => waitFor(sel, signal, timeout),
    settle: async (sel, extra = 380) => {
      await frames(2, signal);
      const el = document.querySelector(sel ?? '[data-tour="preview"]');
      if (el) await waitForStableBox(el, signal);
      await sleep(extra, signal);
    },
    cue: (selector, label) => o.setCue({ stepId, selector, label }),
    cueEl: (el, label) => {
      untag();
      const id = String(++n);
      el.setAttribute('data-tour-cue', id);
      o.setCue({
        stepId,
        selector: `[data-tour-cue="${id}"]`,
        label,
      });
    },
    clearCue: () => {
      untag();
      o.setCue((cue) => (cue?.stepId === stepId ? null : cue));
    },
    retarget: (selector) => o.setOverride(selector),
    mutated: o.markDoc,
    click: (el) => {
      if (el instanceof HTMLElement) {
        el.click();
        o.markDoc();
      }
    },
    type: (el, text) => typeInto(el, text, signal),
    store: () => useDesignStore.getState(),
  };
}
