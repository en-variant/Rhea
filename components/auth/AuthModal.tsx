"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { AuthScreen } from "@/components/AuthScreen";
import type { AuthUser, UserRole } from "@/lib/auth";

type ModalPhase = "closed" | "opening" | "open" | "closing";

const modalPanelVariants = {
  open: { opacity: 1, scale: 1, y: 0, rotateX: 0 },
  closed: { opacity: 0, scale: 0.88, y: 18, rotateX: -8 },
};

export interface AuthModalHandle {
  open: (trigger?: HTMLElement | null, role?: UserRole) => void;
  close: () => void;
}

interface AuthModalProps {
  onSuccess: (user: AuthUser) => void;
  entering?: boolean;
}

export const AuthModal = forwardRef<AuthModalHandle, AuthModalProps>(
  function AuthModal({ onSuccess, entering = false }, ref) {
    const [role, setRole] = useState<UserRole>("client");
    const roleLabel = role === "freelancer" ? "Freelancer" : "Client";
    const [phase, setPhase] = useState<ModalPhase>("closed");
    const phaseRef = useRef<ModalPhase>("closed");
    const dialogRef = useRef<HTMLDialogElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const triggerRef = useRef<HTMLElement | null>(null);
    const reducedMotion = useReducedMotion() ?? false;
    const active = phase !== "closed";
    const transition = reducedMotion
      ? { duration: 0 }
      : { type: "tween" as const, duration: 0.34, ease: "easeOut" as const };

    const setModalPhase = useCallback((nextPhase: ModalPhase) => {
      phaseRef.current = nextPhase;
      setPhase(nextPhase);
    }, []);

    const closeModal = useCallback(() => {
      const currentPhase = phaseRef.current;
      if (currentPhase === "closed" || currentPhase === "closing") return;
      if (currentPhase === "opening" && !dialogRef.current?.open) {
        setModalPhase("closed");
        return;
      }
      setModalPhase("closing");
    }, [setModalPhase]);

    // Do not leave an invisible native modal in the top layer when a
    // browser drops the animation-complete callback (e.g. background tabs).
    useEffect(() => {
      if (phase !== "closing") return;
      const timeout = window.setTimeout(() => {
        if (phaseRef.current === "closing") setModalPhase("closed");
      }, 450);
      return () => window.clearTimeout(timeout);
    }, [phase, setModalPhase]);

    useImperativeHandle(
      ref,
      () => ({
        open(trigger, nextRole = "client") {
          const currentPhase = phaseRef.current;
          if (currentPhase === "closed") {
            setRole(nextRole);
            triggerRef.current =
              trigger ??
              (document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null);
            setModalPhase("opening");
          } else if (currentPhase === "closing") {
            setRole(nextRole);
            setModalPhase("opening");
          }
        },
        close: closeModal,
      }),
      [closeModal, setModalPhase],
    );

    useLayoutEffect(() => {
      if (!active) return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const trigger = triggerRef.current;

      if (!dialog.open) dialog.showModal();
      closeButtonRef.current?.focus();

      return () => {
        if (dialog.open) dialog.close();
        if (trigger?.isConnected) trigger.focus({ preventScroll: true });
        triggerRef.current = null;
      };
    }, [active]);

    if (!active || typeof document === "undefined") return null;

    return createPortal(
      <dialog
        ref={dialogRef}
        aria-labelledby="auth-modal-title"
        className="landing-dialog z-50 inset-0 m-auto h-fit max-h-[92dvh] w-[calc(100%-1rem)] max-w-5xl overflow-hidden rounded-3xl border-0 bg-transparent p-0 text-forestDeep"
        onCancel={(event) => {
          event.preventDefault();
          closeModal();
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            closeModal();
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeModal();
        }}
      >
        <motion.div
          initial="closed"
          animate={phase === "closing" ? "closed" : "open"}
          variants={modalPanelVariants}
          transition={transition}
          onAnimationComplete={(definition) => {
            if (definition === "open" && phaseRef.current === "opening") {
              setModalPhase("open");
            } else if (
              definition === "closed" &&
              phaseRef.current === "closing"
            ) {
              setModalPhase("closed");
            }
          }}
          style={{
            transformPerspective: 1200,
            transformOrigin: "50% 18%",
            willChange: "transform, opacity",
            pointerEvents: phase === "closing" ? "none" : "auto",
          }}
          className="landing-dialog__window relative flex max-h-[92dvh] flex-col overflow-hidden rounded-3xl bg-cream shadow-2xl"
        >
          <h2 id="auth-modal-title" className="sr-only">
            {roleLabel} sign in
          </h2>
          <div className="landing-dialog__chrome z-20 flex shrink-0 items-center justify-between gap-4 border-b border-forest/15 bg-cream/95 px-5 py-3">
            <span className="flex items-center gap-2.5">
              <span aria-hidden="true" className="flex gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-coral" />
                <span className="h-2.5 w-2.5 rounded-full bg-gold" />
                <span className="h-2.5 w-2.5 rounded-full bg-forest" />
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-forestDeep/70">
                Rhea / {roleLabel} workspace
              </span>
            </span>
            <button
              ref={closeButtonRef}
              type="button"
              aria-label={`Close ${role} sign in`}
              onClick={closeModal}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-forest/20 bg-cream text-forestDeep transition-colors hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <AuthScreen
              key={role}
              role={role}
              embedded
              entering={entering}
              onSuccess={(user) => {
                closeModal();
                onSuccess(user);
              }}
            />
          </div>
        </motion.div>
      </dialog>,
      document.body,
    );
  },
);
