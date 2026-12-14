'use client';

interface AnimatedButtonLabelProps {
  idleText: string;
  activeText: string;
  isActive: boolean;
}

export function AnimatedButtonLabel({
  idleText,
  activeText,
  isActive,
}: AnimatedButtonLabelProps) {
  return (
    <span className="grid min-w-0 overflow-hidden whitespace-nowrap text-left">
      <span
        aria-hidden={isActive}
        className="animated-button-label__text animated-button-label__idle col-start-1 row-start-1 min-w-0"
        style={{
          opacity: isActive ? 0 : 1,
          transform: isActive ? 'translateY(-6px)' : 'translateY(0)',
          transitionDelay: isActive ? '0ms' : '120ms',
          pointerEvents: 'none',
        }}
      >
        {idleText}
      </span>
      <span
        aria-hidden={!isActive}
        className="animated-button-label__text animated-button-label__active col-start-1 row-start-1 min-w-0"
        style={{
          opacity: isActive ? 1 : 0,
          transform: isActive ? 'translateY(0)' : 'translateY(6px)',
          transitionDelay: isActive ? '120ms' : '0ms',
          pointerEvents: 'none',
        }}
      >
        {activeText}
      </span>
    </span>
  );
}
