interface RheaThreadSliderInstance {
  destroy(): void;
}

interface RheaThreadSliderOptions {
  mobileBreakpoint?: number;
  route?: Array<[number, number, number]> | null;
  smooth?: number;
  maxSkew?: number;
  maxTilt?: number;
  holdStart?: number;
  holdEnd?: number;
  threadStart?: number;
  travel?: number;
  threadWidth?: number;
  depth?: number;
  revealLag?: number;
}

interface RheaThreadSliderConstructor {
  new (root: HTMLElement, options?: RheaThreadSliderOptions): RheaThreadSliderInstance;
}

declare global {
  interface Window {
    RheaThreadSlider?: RheaThreadSliderConstructor;
  }
}

export {};
