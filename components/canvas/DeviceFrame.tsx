'use client';

import { forwardRef, useEffect, useRef, useState, type ReactNode } from 'react';

export type DeviceType = 'desktop' | 'tablet' | 'mobile';

const DEVICE_WIDTH: Record<DeviceType, number> = {
  desktop: 1280,
  tablet: 768,
  mobile: 390,
};

interface DeviceFrameProps {
  device: DeviceType;
  children: ReactNode;
}

export const DeviceFrame = forwardRef<HTMLDivElement, DeviceFrameProps>(function DeviceFrame(
  { device, children },
  forwardedRef
) {
  const outerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [contentHeight, setContentHeight] = useState(520);
  const targetWidth = DEVICE_WIDTH[device];
  const browserBarHeight = 42;

  useEffect(() => {
    const outer = outerRef.current;
    const content = contentRef.current;
    if (!outer || !content) return;

    const update = () => {
      const available = outer.clientWidth;
      setScale(Math.max(0.2, Math.min(1, available / targetWidth)));
      setContentHeight(Math.max(360, content.scrollHeight));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(outer);
    observer.observe(content);
    return () => observer.disconnect();
  }, [targetWidth]);

  const frameHeight = browserBarHeight + contentHeight;

  return (
    <div ref={outerRef} className="canvas-device-shell w-full overflow-hidden" style={{ height: frameHeight * scale }}>
      <div
        ref={forwardedRef}
        className="canvas-device-frame origin-top-left bg-neutral-100 text-neutral-950"
        data-device={device}
        style={{ width: targetWidth, height: frameHeight, transform: `scale(${scale})` }}
      >
        <div className="flex h-[42px] items-center gap-2 border-b border-neutral-300 bg-neutral-200 px-3">
          <span className="h-2.5 w-2.5 rounded-full border border-neutral-500 bg-white" />
          <span className="h-2.5 w-2.5 rounded-full border border-neutral-500 bg-white" />
          <span className="h-2.5 w-2.5 rounded-full border border-neutral-500 bg-white" />
          <span className="ml-3 h-5 flex-1 border border-neutral-300 bg-white" />
        </div>
        <div ref={contentRef} className="canvas-inner @container w-full bg-white">
          {children}
        </div>
      </div>
    </div>
  );
});
