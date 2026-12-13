declare const RM: {
  rocket(
    button: HTMLElement,
    options?: { onLaunch?: () => void },
  ): Promise<void>;
  flipSwap(
    element: HTMLElement,
    mutate: () => void | Promise<void>,
    options?: { dir?: number; axis?: 'X' | 'Y' },
  ): Promise<void>;
  typeInto(
    element: HTMLInputElement | HTMLTextAreaElement,
    text: string,
    options?: { cps?: number },
  ): Promise<void>;
  backspaceOut(
    element: HTMLInputElement | HTMLTextAreaElement,
    options?: { durationMs?: number },
  ): Promise<void>;
  morph(
    trigger: HTMLElement,
    card: HTMLElement,
    options?: { duration?: number; backdrop?: HTMLElement },
  ): {
    open(): Promise<void>;
    close(): Promise<void>;
  };
  commit(mutate: () => void): Promise<void>;
};

export default RM;
