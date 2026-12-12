"use client";

/**
 * TermsSheet + TermsCheckbox: readable terms of use for the "I accept the terms" checkbox.
 *
 *  <TermsCheckbox>  a real, keyboard-friendly checkbox. The words "terms of use" open the sheet.
 *  <TermsSheet>     a paper sheet that slides up OVER THE RIGHT-HAND PANEL of the auth screen,
 *                   with the full text, a Close button and an "I Agree" button.
 *
 * Why it is not a portal: the auth screen lives inside a <dialog> (top layer). A portal to
 * document.body would render BEHIND it. So the sheet is `absolute inset-0` and must be a direct
 * child of a `relative` container, i.e. the right-hand <section className="relative ..."> in AuthShell.
 *
 * IMPORTANT: this is a DRAFT written in plain language from what the app visibly does. It is not
 * legal advice and it cannot know how your service stores data. Every [bracketed] item is
 * highlighted in gold on screen on purpose: fill them in, then have a lawyer review the text
 * before you launch.
 *
 * Needs only react + framer-motion + Tailwind.
 */

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useId, useRef } from "react";

/* ----------------------------- edit these ----------------------------- */

export const TERMS_CONFIG = {
  owner: "[your name or company]",
  contactEmail: "[contact email]",
  country: "[country or state whose law applies]",
  updated: "December 12, 2026",
};

type Section = { title: string; body: string[] };

function buildSections(c: typeof TERMS_CONFIG): Section[] {
  return [
    {
      title: "About Rhea Notebook",
      body: [
        "Rhea Notebook helps you turn an idea, written in your own words, into a clear brief. It marks what you said (From your words), what still needs your answer (To be confirmed) and what is missing.",
        `${c.owner} runs the service. By creating an account, or by using Rhea as a guest, you agree to these terms.`,
      ],
    },
    {
      title: "Accounts and guests",
      body: [
        "You can use Rhea as a guest or with an account. When you create an account, give accurate details and keep your password private. You are responsible for what happens under your account.",
        "[Say how long guest work is kept and where, for example only in this browser or deleted after a number of days.]",
        `If you think someone else has used your account, write to ${c.contactEmail}.`,
      ],
    },
    {
      title: "Your content",
      body: [
        "What you write, paste or upload stays yours. You give " +
          c.owner +
          " permission to store and process it only to run Rhea for you: to read your text, build your brief and show it back to you.",
        "Do not add content you have no right to share. Do not add personal details about other people unless you are allowed to.",
      ],
    },
    {
      title: "What Rhea produces",
      body: [
        "Briefs, flags and suggestions come from analysing your words, and they can be incomplete or wrong. A From your words flag means Rhea found the detail in your text. It does not mean the detail is correct.",
        "Check every brief before you rely on it, send it to a freelancer or use it in a contract.",
      ],
    },
    {
      title: "Using Rhea fairly",
      body: [
        "Do not break the law, try to get into other people's accounts, overload or probe the service, copy it in bulk, or use it to send spam or harmful content. We may limit or close accounts that do.",
      ],
    },
    {
      title: "Privacy",
      body: [
        "[Link to your privacy policy.]",
        "[Describe what personal data you store, where, for how long, and who can see it.]",
      ],
    },
    {
      title: "Availability and changes",
      body: [
        "We try to keep Rhea running, but we cannot promise it will always be available. Features can change or be removed.",
        "[Say how people will be told about a change that affects their saved work.]",
      ],
    },
    {
      title: "Ending your account",
      body: [
        "You can stop using Rhea at any time. We may suspend or close an account that breaks these terms.",
        "[Explain how to delete an account and what happens to saved work afterwards.]",
      ],
    },
    {
      title: "Liability",
      body: [
        `[Add the limits on liability and warranties that apply under the law of ${c.country}. Have a lawyer check this section.]`,
      ],
    },
    {
      title: "Changes to these terms and contact",
      body: [
        "We may update these terms. The date at the top shows the latest version. If you keep using Rhea after an update, you accept the new terms.",
        `Questions about these terms: ${c.contactEmail}.`,
      ],
    },
  ];
}

/* -------------------------------- UI -------------------------------- */

const DISPLAY = "var(--font-fraunces, Fraunces), Georgia, serif";
const SANS = "var(--font-dm-sans, 'DM Sans'), system-ui, sans-serif";

/** Highlights every [bracketed] placeholder so it cannot ship unnoticed. */
function Rich({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\])/g);
  return (
    <>
      {parts.map((p, i) =>
        /^\[[^\]]+\]$/.test(p) ? (
          <mark
            key={i}
            title="Fill this in before launch"
            className="rounded-sm px-1"
            style={{ background: "rgba(217,164,65,0.38)", color: "inherit" }}
          >
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

type TermsSheetProps = {
  open: boolean;
  onClose: () => void;
  /** If given, an "I Agree" button appears. Tick the checkbox and close the sheet in here. */
  onAccept?: () => void;
};

export function TermsSheet({ open, onClose, onAccept }: TermsSheetProps) {
  const reduce = !!useReducedMotion();
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const sections = buildSections(TERMS_CONFIG);

  // Focus handling: move focus in, keep Tab inside, close on Escape, give focus back.
  useEffect(() => {
    if (!open) return;
    returnTo.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Stop the surrounding <dialog> from closing too.
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const nodes = sheetRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, [tabindex]:not([tabindex="-1"])',
      );
      if (!nodes || nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      returnTo.current?.focus?.();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="absolute inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close terms of use"
            onClick={onClose}
            className="absolute inset-0 cursor-default"
            style={{ background: "rgba(18,60,43,0.38)" }}
          />

          <motion.div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="relative flex w-full max-w-md flex-col overflow-hidden rounded-2xl border"
            style={{
              maxHeight: "100%",
              background: "#F7F5EE",
              borderColor: "rgba(18,60,43,0.15)",
              boxShadow: "8px 8px 0 0 rgba(18,60,43,0.18)",
            }}
            initial={reduce ? { opacity: 0 } : { y: "40%", opacity: 0, rotate: 1.5 }}
            animate={reduce ? { opacity: 1 } : { y: 0, opacity: 1, rotate: 0 }}
            exit={reduce ? { opacity: 0 } : { y: "30%", opacity: 0, transition: { duration: 0.16 } }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
          >
            {/* header */}
            <div className="flex items-start justify-between gap-4 px-6 pb-3 pt-6">
              <div>
                <h2
                  id={titleId}
                  className="relative inline-block text-2xl font-semibold leading-tight"
                  style={{ fontFamily: DISPLAY, color: "#123C2B" }}
                >
                  Rhea Notebook Terms of Use
                  <svg
                    aria-hidden
                    viewBox="0 0 200 10"
                    preserveAspectRatio="none"
                    className="absolute -bottom-2 left-0 h-2.5 w-full overflow-visible"
                  >
                    <motion.path
                      d="M2 6 C 40 1, 80 9, 120 4 S 180 3, 198 6"
                      fill="none"
                      stroke="#FF6F59"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      initial={{ pathLength: reduce ? 1 : 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ delay: 0.25, duration: 0.6, ease: "easeInOut" }}
                    />
                  </svg>
                </h2>
                <p className="mt-3 text-sm" style={{ color: "#5C6B62", fontFamily: SANS }}>
                  Last updated {TERMS_CONFIG.updated}
                </p>
              </div>

              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-[#123C2B]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6F59]"
                style={{ color: "#123C2B" }}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  aria-hidden
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            {/* text */}
            <div
              tabIndex={0}
              aria-label="Terms of use text"
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-y px-6 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#FF6F59]"
              style={{ borderColor: "rgba(18,60,43,0.12)", fontFamily: SANS, color: "#1A2621" }}
            >
              {sections.map((s, i) => (
                <section key={s.title} className={i === 0 ? "" : "mt-6"}>
                  <h3
                    className="text-lg font-semibold leading-snug"
                    style={{ fontFamily: DISPLAY, color: "#123C2B" }}
                  >
                    {i + 1}. {s.title}
                  </h3>
                  {s.body.map((p, j) => (
                    <p key={j} className="mt-2 max-w-[62ch] text-[15px] leading-relaxed">
                      <Rich text={p} />
                    </p>
                  ))}
                </section>
              ))}
            </div>

            {/* actions */}
            <div className="flex items-center justify-end gap-3 px-6 py-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-[#123C2B]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6F59]"
                style={{ color: "#123C2B", fontFamily: SANS }}
              >
                Close
              </button>
              {onAccept && (
                <motion.button
                  type="button"
                  onClick={onAccept}
                  className="rounded-xl px-5 py-2.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6F59]"
                  style={{ background: "#123C2B", color: "#F7F5EE", fontFamily: SANS }}
                  initial={false}
                  animate={{ x: 0, y: 0, boxShadow: "3px 3px 0 0 #FF6F59" }}
                  whileHover={reduce ? undefined : { x: -1, y: -1, boxShadow: "5px 5px 0 0 #FF6F59" }}
                  whileTap={reduce ? undefined : { x: 2, y: 2, boxShadow: "1px 1px 0 0 #FF6F59" }}
                >
                  I Agree
                </motion.button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------ checkbox ------------------------------ */

type TermsCheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  onOpenTerms: () => void;
  /** e.g. "Accept the terms of use to create an account." */
  error?: string | null;
};

export function TermsCheckbox({
  checked,
  onChange,
  onOpenTerms,
  error,
}: TermsCheckboxProps) {
  const id = useId();
  const errId = `${id}-error`;
  const reduce = !!useReducedMotion();
  const bad = !!error && !checked;

  return (
    <div>
      <label
        htmlFor={id}
        className="flex cursor-pointer items-start gap-3 text-sm leading-snug"
        style={{ color: "#1A2621", fontFamily: SANS }}
      >
        <input
          id={id}
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={bad}
          aria-describedby={bad ? errId : undefined}
        />
        <motion.span
          aria-hidden
          className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#FF6F59]"
          initial={false}
          animate={{
            backgroundColor: checked ? "#123C2B" : "rgba(247,245,238,0)",
            borderColor: checked ? "#123C2B" : bad ? "#E2553F" : "rgba(18,60,43,0.45)",
          }}
          transition={{ duration: reduce ? 0 : 0.18 }}
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5">
            <motion.path
              d="M5 12.5l4.5 4.5L19 7.5"
              fill="none"
              stroke="#F7F5EE"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={false}
              animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
              transition={{ duration: reduce ? 0 : 0.2, ease: "easeOut" }}
            />
          </svg>
        </motion.span>

        <span>
          I accept the{" "}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onOpenTerms();
            }}
            className="underline decoration-[#C85A48] decoration-2 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C85A48]"
            style={{ color: "#123C2B", fontWeight: 600 }}
          >
            workspace terms of use
          </button>
          .
        </span>
      </label>

      <AnimatePresence>
        {bad && (
          <motion.p
            id={errId}
            role="alert"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden pt-2 text-sm"
            style={{ color: "#B3321F", fontFamily: SANS }}
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
