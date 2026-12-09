// components/Logo.tsx - Rhea Notebook final logo
import * as React from "react";
import { gsap } from "gsap";

type Props = {
  variant?: "dark" | "light";
  width?: number;
  className?: string;
  title?: string;
  animName?: "header-logo";
};

const C = {
  dark: { word: "#f1ecd9", bracket: "#d9654a", sub: "#cfd8c8", bead: "#f1ecd9" },
  light: { word: "#1f4d38", bracket: "#d9654a", sub: "#b5452b", bead: "#d9654a" },
} as const;

export function Logo({
  variant = "dark",
  width = 180,
  className,
  title = "Rhea Notebook",
  animName,
}: Props) {
  const svgRef = React.useRef<SVGSVGElement>(null);
  const clipPrefix = React.useId().replace(/:/g, "");
  const c = C[variant];
  const w = Math.max(120, width);

  React.useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !animName) return;
    const mediaQuery = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
    if (mediaQuery?.matches) return;

    const context = gsap.context(() => {
      const left = svg.querySelectorAll<SVGPathElement>("[data-logo-bracket='left']");
      const right = svg.querySelectorAll<SVGPathElement>("[data-logo-bracket='right']");
      const letters = svg.querySelectorAll<SVGTextElement>("[data-logo-letter]");
      const dot = svg.querySelectorAll<SVGCircleElement>("[data-logo-dot]");
      const shine = svg.querySelectorAll<SVGRectElement>("[data-logo-shine]");
      const timeline = gsap.timeline({ defaults: { ease: "expo.out" } });

      timeline
        .from(left, { x: -30, opacity: 0, duration: 0.7 })
        .from(right, { x: 30, opacity: 0, duration: 0.7 }, "<")
        .from(letters, { yPercent: 115, opacity: 0, duration: 0.9, stagger: 0.05, transformOrigin: "50% 100%" }, "-=0.4")
        .from(dot, { y: -40, opacity: 0, duration: 0.8, ease: "power3.out" }, "-=0.3")
        .to(dot, { y: 6, duration: 0.16, ease: "power2.out" }, "-=0.12")
        .to(dot, { y: 0, duration: 0.22, ease: "power2.out" })
        .fromTo(shine, { x: -80, opacity: 0 }, { x: 260, opacity: 0.32, duration: 0.8, ease: "power2.inOut", clearProps: "opacity" }, "-=0.2");
    }, svg);

    return () => context.revert();
  }, [variant, width, animName]);

  return (
    <svg
      ref={svgRef}
      data-logo-root
      data-anim={animName}
      className={className}
      width={w}
      height={(w * 150) / 370}
      viewBox="0 0 370 150"
      role="img"
      aria-label={title}
      style={{ display: "block", overflow: "visible" }}
    >
      <path data-logo-bracket="left" d="M40 40L16 70L40 100" fill="none" stroke={c.bracket} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <g>
        <defs>
          {[
            { letter: "R", x: 52, width: 48 },
            { letter: "h", x: 100, width: 48 },
            { letter: "e", x: 148, width: 48 },
            { letter: "a", x: 196, width: 68 },
          ].map(({ letter, x, width: letterWidth }) => (
            <clipPath key={letter} id={`rhea-logo-${clipPrefix}-${letter}`}>
              <rect x={x} y="18" width={letterWidth} height="96" rx="4" />
            </clipPath>
          ))}
        </defs>
        {[
          { letter: "R", x: 58 },
          { letter: "h", x: 108 },
          { letter: "e", x: 158 },
          { letter: "a", x: 208 },
        ].map(({ letter, x }) => (
          <g key={letter} clipPath={`url(#rhea-logo-${clipPrefix}-${letter})`}>
            <text
              data-logo-letter
              x={x}
              y="100"
              fontFamily="var(--font-fraunces, Fraunces), Georgia, serif"
              fontWeight={600}
              fontSize="92"
              fill={c.word}
            >
              {letter}
            </text>
          </g>
        ))}
      </g>
      <path d="M286 106C300 86 306 60 316 38" fill="none" stroke={c.bracket} strokeWidth="6" strokeLinecap="round" />
      <circle data-logo-dot cx="316" cy="38" r="6.5" fill={c.bead} />
      <path data-logo-bracket="right" d="M330 40L354 70L330 100" fill="none" stroke={c.bracket} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect data-logo-shine x="52" y="22" width="32" height="88" rx="16" fill="#ffffff" opacity="0" transform="skewX(-14)" />
      <text x="60" y="134" fontFamily="var(--font-jetbrains-mono, 'JetBrains Mono'), ui-monospace, monospace" fontWeight={500} fontSize="15" letterSpacing="9" fill={c.sub}>NOTEBOOK</text>
    </svg>
  );
}

export function LogoIcon({
  size = 36,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 96 96" role="img" aria-label="Rhea Notebook" style={{ display: "block" }}>
      <rect width="96" height="96" rx="22" fill="#1f4d38" />
      <path d="M33 74V24h19a14.5 14.5 0 0 1 0 29H33M51 53l17 21" fill="none" stroke="#f1ecd9" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="72" cy="26" r="7" fill="#d9654a" />
    </svg>
  );
}

export default Logo;
