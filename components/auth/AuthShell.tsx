"use client";

/**
 * AuthShell: animated sign in / create account screen.
 *
 * Visual shell only. Your real auth logic stays yours: pass it as `onSubmit`
 * (throw an Error with a readable message to show it under the form).
 *
 *  - Left panel: a coral thread draws itself across forest green, three notes land on it
 *    wearing the same flags as the Review step (From your words / To be confirmed / Missing).
 *  - Tabs slide a pill between Sign in and Create account; the form slides in from the
 *    side you are moving towards.
 *  - Floating labels, a coral underline that grows on focus, a show/hide password eye.
 *  - Submit button: stamped offset shadow, spinner while loading, check mark on success,
 *    card shakes on error.
 *
 * Needs only react + framer-motion + Tailwind. Respects prefers-reduced-motion.
 */

import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import { useCallback, useEffect, useId, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { evaluatePassword, MIN_PASSWORD_CHARS, MAX_PASSWORD_CHARS } from "@/lib/auth/password-policy";
import { TermsCheckbox, TermsSheet } from "./TermsSheet";

export type AuthMode = "signin" | "signup";
export type AuthValues = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  remember: boolean;
  acceptedTerms: boolean;
};

type AuthShellProps = {
  initialMode?: AuthMode;
  /** Run your real sign in / sign up here. Throw an Error to show a message. */
  onSubmit: (mode: AuthMode, values: AuthValues) => Promise<void> | void;
  onGuest?: () => Promise<void> | void;
  onModeChange?: (mode: AuthMode) => void;
  /** Your existing <Logo /> goes here. */
  logo?: ReactNode;
  embedded?: boolean;
  entering?: boolean;
};

const DISPLAY = "var(--font-fraunces, Fraunces), Georgia, serif";
const SANS = "var(--font-dm-sans, 'DM Sans'), system-ui, sans-serif";
const HAND = "var(--font-caveat, Caveat), cursive";
const MONO = "var(--font-jetbrains-mono, 'JetBrains Mono'), monospace";

const COPY: Record<AuthMode, { title: string; sub: string; cta: string }> = {
  signin: {
    title: "Welcome back",
    sub: "Pick up your notebook where you left it.",
    cta: "Sign in",
  },
  signup: {
    title: "Start your notebook",
    sub: "Write your idea in your own words. Rhea keeps track of the rest.",
    cta: "Create account",
  },
};

export function AuthShell({
  initialMode = "signin",
  onSubmit,
  onGuest,
  onModeChange,
  logo,
  embedded = false,
  entering = false,
}: AuthShellProps) {
  const rm = !!useReducedMotion();
  const instant = rm || embedded;
  const uid = useId();
  const shake = useAnimationControls();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [direction, setDirection] = useState(0);
  const [values, setValues] = useState<AuthValues>({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    remember: false,
    acceptedTerms: false,
  });
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [termsOpen, setTermsOpen] = useState(false);

  const set = <K extends keyof AuthValues,>(key: K) => (value: AuthValues[K]) =>
    setValues((previous) => ({ ...previous, [key]: value }));
  const closeTerms = useCallback(() => setTermsOpen(false), []);

  // If the app does not navigate away after success, return the button to normal.
  useEffect(() => {
    if (status !== "done") return;
    const id = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(id);
  }, [status]);

  const panel = useMemo<Variants>(
    () => ({
      enter: (d: number) => ({ opacity: instant ? 1 : 0, x: instant ? 0 : d * 36 }),
      center: {
        opacity: 1,
        x: 0,
        transition: {
          staggerChildren: instant ? 0 : 0.07,
          delayChildren: instant ? 0 : 0.04,
          duration: instant ? 0 : 0.28,
        },
      },
      exit: (d: number) => ({
        opacity: instant ? 1 : 0,
        x: instant ? 0 : d * -36,
        transition: { duration: instant ? 0 : 0.16 },
      }),
    }),
    [instant],
  );

  const item = useMemo<Variants>(
    () => ({
      enter: { opacity: instant ? 1 : 0, y: instant ? 0 : 12 },
      center: { opacity: 1, y: 0 },
    }),
    [instant],
  );

  function switchMode(next: AuthMode) {
    if (next === mode || status === "loading" || entering) return;
    setDirection(next === "signup" ? 1 : -1);
    setMode(next);
    setError(null);
    onModeChange?.(next);
  }

  function fail(message: string) {
    setError(message);
    if (!rm) shake.start({ x: [0, -9, 9, -6, 6, 0], transition: { duration: 0.42 } });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status !== "idle" || entering) return;

    const form = e.currentTarget;
    const clean: AuthValues = {
      name: values.name.trim(),
      email: values.email.trim(),
      password: values.password,
      confirmPassword: values.confirmPassword,
      remember: values.remember,
      acceptedTerms: values.acceptedTerms,
    };
    const missingFields: string[] = [];
    if (mode === "signup" && !clean.name) missingFields.push("name");
    if (!clean.email) missingFields.push("email address");
    if (!clean.password) missingFields.push("password");
    if (mode === "signup" && !clean.confirmPassword) {
      missingFields.push("password confirmation");
    }
    if (mode === "signup" && !clean.acceptedTerms) {
      missingFields.push("terms acceptance");
    }
    if (missingFields.length > 0) {
      fail(`Please complete the required fields: ${missingFields.join(", ")}.`);
      return;
    }

    if (mode === "signup") {
      if (clean.name.length < 2 || clean.name.length > 60) {
        fail("Your name must be 2–60 characters.");
        return;
      }
      const policy = evaluatePassword(clean.password, clean.email);
      if (!policy.valid) {
        fail(policy.reason ?? "Password does not meet the requirements.");
        return;
      }
      if (clean.password !== clean.confirmPassword) {
        fail("Passwords do not match.");
        return;
      }
    }

    if (!form.checkValidity()) {
      const invalidField = form.querySelector<HTMLInputElement>(":invalid");
      fail(
        invalidField?.validity.typeMismatch
          ? "Enter a valid email address."
          : "Check the required fields and try again.",
      );
      return;
    }

    setError(null);
    setStatus("loading");
    try {
      await onSubmit(mode, clean);
      setStatus("done");
    } catch (err) {
      setStatus("idle");
      fail(err instanceof Error && err.message ? err.message : "That did not work. Try again.");
    }
  }

  async function handleGuest() {
    if (!onGuest || status !== "idle" || entering) return;
    setError(null);
    setStatus("loading");
    try {
      await onGuest();
      setStatus("done");
    } catch (err) {
      setStatus("idle");
      fail(err instanceof Error && err.message ? err.message : "That did not work. Try again.");
    }
  }

  return (
    <main
      className={embedded ? "grid w-full md:grid-cols-[1.05fr_1fr]" : "grid min-h-screen md:grid-cols-[1.05fr_1fr]"}
      style={{ background: "#F7F1E3" }}
    >
      <ArtPanel rm={rm} />

      <section
        className="relative flex items-center justify-center px-5 py-10 sm:px-10"
        style={{
          backgroundImage: "radial-gradient(rgba(31,77,58,0.06) 1px, transparent 1px)",
          backgroundSize: "7px 7px",
        }}
      >
        <motion.div
          className="w-full max-w-md"
          initial={instant ? false : { opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={instant ? { duration: 0 } : { type: "spring", stiffness: 160, damping: 20 }}
        >
          {logo && <div className="mb-6">{logo}</div>}

          <motion.div
            animate={shake}
            className="rounded-2xl border p-7"
            style={{
              background: "#FFFBF0",
              borderColor: "rgba(31,77,58,0.12)",
              boxShadow: "8px 8px 0 0 rgba(31,77,58,0.12)",
            }}
          >
            {/* tabs */}
            <div
              role="tablist"
              aria-label="Account"
              className="relative grid grid-cols-2 rounded-full border p-1"
              style={{ background: "#F7F1E3", borderColor: "rgba(31,77,58,0.15)" }}
            >
              {(["signin", "signup"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className="relative z-10 rounded-full px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6F59]"
                  style={{ color: mode === m ? "#F7F1E3" : "#1F4D3A", fontFamily: SANS }}
                >
                  {mode === m && (
                    <motion.span
                      layoutId={`${uid}-pill`}
                      className="absolute inset-0 -z-10 rounded-full"
                      style={{ background: "#1F4D3A" }}
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  {COPY[m].cta}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait" custom={instant ? 0 : direction} initial={!instant}>
              <motion.form
                key={mode}
                custom={instant ? 0 : direction}
                variants={panel}
                initial={instant ? false : "enter"}
                animate="center"
                exit="exit"
                onSubmit={handleSubmit}
                noValidate
                className="mt-6"
              >
                <motion.div variants={item}>
                  <h1
                    className="text-3xl font-semibold leading-tight"
                    style={{ fontFamily: DISPLAY, color: "#1F4D3A" }}
                  >
                    {COPY[mode].title}
                  </h1>
                  <p className="mt-1 text-sm" style={{ fontFamily: SANS, color: "#5C6B62" }}>
                    {COPY[mode].sub}
                  </p>
                </motion.div>

                {mode === "signup" && (
                  <motion.div variants={item}>
                    <AuthField
                      label="Your name"
                      value={values.name}
                      onChange={set("name")}
                      autoComplete="name"
                      required
                      minLength={2}
                      maxLength={60}
                    />
                  </motion.div>
                )}

                <motion.div variants={item}>
                  <AuthField
                    label="Email address"
                    type="email"
                    value={values.email}
                    onChange={set("email")}
                    autoComplete="email"
                    required
                  />
                </motion.div>

                <motion.div variants={item}>
                  <PasswordField
                    value={values.password}
                    onChange={set("password")}
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    required
                    minLength={mode === "signin" ? 1 : MIN_PASSWORD_CHARS}
                    maxLength={MAX_PASSWORD_CHARS}
                    describedBy={mode === "signup" ? `${uid}-password-hint` : undefined}
                  />
                  {mode === "signup" && (
                    <p id={`${uid}-password-hint`} className="mt-2 text-xs leading-relaxed" style={{ color: "#5C6B62", fontFamily: SANS }}>
                      Use {MIN_PASSWORD_CHARS}–{MAX_PASSWORD_CHARS} characters. Avoid common passwords and your email username.
                    </p>
                  )}
                </motion.div>

                {mode === "signup" ? (
                  <>
                    <motion.div variants={item}>
                      <AuthField
                        label="Confirm password"
                        type="password"
                        value={values.confirmPassword}
                        onChange={set("confirmPassword")}
                        autoComplete="new-password"
                        required
                        minLength={MIN_PASSWORD_CHARS}
                        maxLength={MAX_PASSWORD_CHARS}
                      />
                    </motion.div>
                    <motion.div variants={item} className="pt-4">
                      <TermsCheckbox
                        checked={values.acceptedTerms}
                        onChange={set("acceptedTerms")}
                        onOpenTerms={() => setTermsOpen(true)}
                      />
                    </motion.div>
                  </>
                ) : (
                  <motion.label
                    variants={item}
                    className="flex items-center gap-2 pt-4 text-sm"
                    style={{ color: "#1F4D3A", fontFamily: SANS }}
                  >
                    <input
                      type="checkbox"
                      checked={values.remember}
                      onChange={(e) => set("remember")(e.target.checked)}
                    />
                    <span>Keep me signed in for 30 days</span>
                  </motion.label>
                )}

                <AnimatePresence>
                  {error && (
                    <motion.p
                      role="alert"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden pt-4 text-sm"
                      style={{ color: "#B3321F", fontFamily: SANS }}
                    >
                      {error}
                    </motion.p>
                  )}
                </AnimatePresence>

                <motion.div variants={item} className="pt-6">
                  <SubmitButton
                    status={status}
                    label={COPY[mode].cta}
                    rm={rm}
                  />
                </motion.div>

                {onGuest && (
                  <motion.div variants={item} className="pt-4 text-center">
                    <button
                      type="button"
                      onClick={() => void handleGuest()}
                      className="text-sm underline decoration-wavy decoration-[#FF6F59] underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6F59]"
                      style={{ color: "#1F4D3A", fontFamily: SANS }}
                    >
                      Continue as guest
                    </button>
                  </motion.div>
                )}
              </motion.form>
            </AnimatePresence>
          </motion.div>
        </motion.div>
        <TermsSheet
          open={termsOpen}
          onClose={closeTerms}
          onAccept={() => {
            set("acceptedTerms")(true);
            closeTerms();
          }}
        />
      </section>
    </main>
  );
}

/* ---------------------------- form pieces ---------------------------- */

function AuthField({
  label,
  type = "text",
  value,
  onChange,
  autoComplete,
  trailing,
  required = false,
  minLength,
  maxLength,
  describedBy,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  trailing?: ReactNode;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  describedBy?: string;
}) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const lifted = focused || value.length > 0;

  return (
    <div className="relative pt-6">
      <motion.label
        htmlFor={id}
        className="pointer-events-none absolute left-0 origin-left"
        style={{ top: 34, fontFamily: SANS }}
        initial={false}
        animate={{
          y: lifted ? -26 : 0,
          scale: lifted ? 0.8 : 1,
          color: focused ? "#E2553F" : "#5C6B62",
        }}
        transition={{ type: "spring", stiffness: 380, damping: 28 }}
      >
        {label}
      </motion.label>

      <input
        id={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="w-full border-0 border-b-2 bg-transparent pb-2 pr-10 pt-2 text-base outline-none"
        style={{ borderColor: "rgba(31,77,58,0.2)", color: "#1F2A24", fontFamily: SANS }}
      />

      <motion.span
        aria-hidden
        className="absolute bottom-0 left-0 h-0.5 w-full origin-left"
        style={{ background: "#FF6F59" }}
        initial={false}
        animate={{ scaleX: focused ? 1 : 0 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
      />

      {trailing && <div className="absolute bottom-1.5 right-0">{trailing}</div>}
    </div>
  );
}

function PasswordField({
  value,
  onChange,
  autoComplete,
  required,
  minLength,
  maxLength,
  describedBy,
}: {
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  required: boolean;
  minLength: number;
  maxLength: number;
  describedBy?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <AuthField
      label="Password"
      type={visible ? "text" : "password"}
      value={value}
      onChange={onChange}
      autoComplete={autoComplete}
      required={required}
      minLength={minLength}
      maxLength={maxLength}
      describedBy={describedBy}
      trailing={
        <button
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
          className="grid h-8 w-8 place-items-center rounded-full transition-colors hover:bg-[#1F4D3A]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FF6F59]"
          style={{ color: "#1F4D3A" }}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            <motion.path
              d="M4 4l16 16"
              initial={false}
              animate={{ pathLength: visible ? 0 : 1, opacity: visible ? 0 : 1 }}
              transition={{ duration: 0.2 }}
            />
          </svg>
        </button>
      }
    />
  );
}

function SubmitButton({
  status,
  label,
  rm,
}: {
  status: "idle" | "loading" | "done";
  label: string;
  rm: boolean;
}) {
  const idle = status === "idle";
  return (
    <motion.button
      type="submit"
      className="relative flex h-12 w-full items-center justify-center overflow-hidden rounded-xl font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6F59]"
      style={{ color: "#F7F1E3", fontFamily: SANS }}
      initial={false}
      animate={{
        backgroundColor: status === "done" ? "#2F9E63" : "#1F4D3A",
        x: 0,
        y: 0,
        boxShadow: "4px 4px 0 0 #FF6F59",
      }}
      whileHover={rm || !idle ? undefined : { x: -2, y: -2, boxShadow: "6px 6px 0 0 #FF6F59" }}
      whileTap={rm || !idle ? undefined : { x: 3, y: 3, boxShadow: "1px 1px 0 0 #FF6F59" }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {status === "idle" && (
          <motion.span
            key="idle"
            initial={{ y: rm ? 0 : 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: rm ? 0 : -14, opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            {label}
          </motion.span>
        )}

        {status === "loading" && (
          <motion.span
            key="loading"
            aria-label="Working"
            role="status"
            className="block h-5 w-5 rounded-full border-2"
            style={{ borderColor: "rgba(247,241,227,0.3)", borderTopColor: "#F7F1E3" }}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1, rotate: 360 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{
              rotate: { repeat: Infinity, duration: 0.8, ease: "linear" },
              default: { duration: 0.16 },
            }}
          />
        )}

        {status === "done" && (
          <motion.svg
            key="done"
            viewBox="0 0 24 24"
            className="h-6 w-6"
            role="img"
            aria-label="Done"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 18 }}
          >
            <motion.path
              d="M5 12.8l4.4 4.4L19 7.6"
              fill="none"
              stroke="#fff"
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: rm ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.3, delay: 0.08, ease: "easeOut" }}
            />
          </motion.svg>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

/* ----------------------------- art panel ----------------------------- */

const CHIP = {
  confirmed: { label: "From your words", bg: "#E2F1E7", ink: "#1F4D3A", dot: "#2F9E63" },
  tbc: { label: "To be confirmed", bg: "#FFE7E1", ink: "#B3321F", dot: "#FF6F59" },
  missing: { label: "Missing", bg: "#FBF0D2", ink: "#7A5A12", dot: "#D9A441" },
} as const;

const NOTES = [
  {
    text: "I need a website for my bakery.",
    chip: "confirmed",
    pos: "left-[10%] top-[36%]",
    rot: -3,
    delay: 1.0,
  },
  {
    text: "Maybe people can book a table?",
    chip: "tbc",
    pos: "right-[8%] top-[54%]",
    rot: 2.5,
    delay: 1.5,
  },
  {
    text: "Budget and deadline",
    chip: "missing",
    pos: "left-[16%] top-[72%]",
    rot: -2,
    delay: 2.0,
  },
] as const;

function ArtPanel({ rm }: { rm: boolean }) {
  return (
    <aside aria-hidden className="relative hidden overflow-hidden md:block" style={{ background: "#1F4D3A" }}>
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 400 640"
        preserveAspectRatio="xMidYMid slice"
      >
        <path
          d="M -10 90 C 110 20, 200 160, 120 260 S 40 420, 170 470 S 330 430, 300 540 S 260 600, 330 615"
          fill="none"
          stroke="rgba(247,241,227,0.14)"
          strokeWidth={2}
          strokeDasharray="3 9"
          strokeLinecap="round"
        />
        <motion.path
          d="M -10 90 C 110 20, 200 160, 120 260 S 40 420, 170 470 S 330 430, 300 540 S 260 600, 330 615"
          fill="none"
          stroke="#FF6F59"
          strokeWidth={3.2}
          strokeLinecap="round"
          initial={{ pathLength: rm ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 2.4, ease: "easeInOut" }}
        />
        <motion.circle
          cx="330"
          cy="615"
          r="6"
          fill="#FF6F59"
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          initial={{ scale: rm ? 1 : 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: rm ? 0 : 2.3, type: "spring", stiffness: 300, damping: 14 }}
        />
      </svg>

      <div className="relative z-10 px-10 pt-12">
        <h2
          className="max-w-[16ch] text-4xl font-semibold leading-[1.08]"
          style={{ fontFamily: DISPLAY, color: "#F7F1E3" }}
        >
          Every detail has a story.
        </h2>
        <p className="mt-3 text-2xl leading-tight" style={{ fontFamily: HAND, color: "#F2C879" }}>
          your idea, in your own words
        </p>
      </div>

      {NOTES.map((n) => {
        const chip = CHIP[n.chip];
        return (
          <motion.div
            key={n.text}
            className={`absolute z-10 w-[15rem] ${n.pos}`}
            initial={rm ? { opacity: 1, rotate: n.rot } : { opacity: 0, y: -24, rotate: n.rot * 3 }}
            animate={{ opacity: 1, y: 0, rotate: n.rot }}
            transition={{ delay: rm ? 0 : n.delay, type: "spring", stiffness: 160, damping: 14 }}
          >
            <div
              className="rounded-md px-4 py-3"
              style={{ background: "#FFFBF0", boxShadow: "4px 5px 0 0 rgba(0,0,0,0.22)" }}
            >
              <p className="text-[15px] leading-snug" style={{ color: "#1F2A24", fontFamily: SANS }}>
                {n.text}
              </p>
              <span
                className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[12px] font-semibold"
                style={{ background: chip.bg, color: chip.ink, fontFamily: MONO }}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: chip.dot }} />
                {chip.label}
              </span>
            </div>
          </motion.div>
        );
      })}
    </aside>
  );
}
