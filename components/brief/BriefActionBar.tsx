'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Check,
  Copy,
  Download,
  FileText,
  Link2,
} from 'lucide-react';
import { AnimatedButtonLabel } from '@/components/AnimatedButtonLabel';

type ActionKey = 'link' | 'brief';

interface BriefActionBarProps {
  onCopyLink: () => Promise<boolean>;
  onCopyBrief: () => Promise<boolean>;
  onDownloadMarkdown: () => boolean;
  onDownloadDocx?: () => Promise<boolean>;
  onDownloadJson?: () => boolean;
  exportingWord?: boolean;
}

const FOCUS_STYLES =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4D3A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F1E3]';

export function BriefActionBar({
  onCopyLink,
  onCopyBrief,
  onDownloadMarkdown,
  onDownloadDocx,
  onDownloadJson,
  exportingWord,
}: BriefActionBarProps) {
  const reduceMotion = useReducedMotion();
  const [activeAction, setActiveAction] = useState<ActionKey | null>(null);
  const [feedbackSequence, setFeedbackSequence] = useState(0);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const actionAttempt = useRef(0);

  useEffect(() => () => {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
  }, []);

  function showFeedback(action: ActionKey) {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    setActiveAction(action);
    setFeedbackSequence((sequence) => sequence + 1);
    feedbackTimer.current = setTimeout(() => {
      setActiveAction((current) => current === action ? null : current);
    }, 2000);
  }

  async function copy(action: ActionKey, callback: () => Promise<boolean>) {
    const attempt = ++actionAttempt.current;
    if (await callback() && attempt === actionAttempt.current) showFeedback(action);
  }

  const linkCopied = activeAction === 'link';
  const briefCopied = activeAction === 'brief';

  return (
    <div className="mb-6 flex w-full flex-wrap items-center justify-between gap-3">
      <div className="relative inline-flex shrink-0">
        <div className="relative inline-flex">
          <AnimatePresence>
            {linkCopied && !reduceMotion && (
              <motion.span
                key={`link-stamp-${feedbackSequence}`}
                initial={{ opacity: 0, y: 4, scale: 0.9 }}
                animate={{ opacity: 1, y: -32, scale: 1 }}
                exit={{ opacity: 0, y: -40 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#1F4D3A]/30 bg-[#1F4D3A] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#F7F1E3] shadow-sm"
              >
                Ready to paste
              </motion.span>
            )}
          </AnimatePresence>
          <motion.button
            type="button"
            data-interactive-motion-surface=""
            whileTap={reduceMotion ? undefined : { scale: 0.96 }}
            onClick={() => void copy('link', onCopyLink)}
            className={`relative inline-flex h-10 shrink-0 items-center gap-2 overflow-hidden whitespace-nowrap rounded-xl border px-4 text-sm font-medium transition-colors ${FOCUS_STYLES} ${
              linkCopied
                ? 'border-[#1F4D3A] bg-[#1F4D3A]/10 text-[#1F4D3A]'
                : 'border-[#14352A]/15 bg-[#FBF8F1] text-[#14352A] hover:bg-[#EFE6D0]'
            }`}
          >
            {linkCopied && !reduceMotion && (
              <motion.span
                key={`link-ring-${feedbackSequence}`}
                aria-hidden="true"
                initial={{ opacity: 0.65, scale: 0.95 }}
                animate={{ opacity: 0, scale: 1.25 }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-0 rounded-xl border-2 border-[#1F4D3A]"
              />
            )}
            <span className="relative z-10 inline-flex min-w-0 items-center gap-1.5">
              <IconSwap
                done={linkCopied}
                reduceMotion={!!reduceMotion}
                idle={<Link2 className="h-4 w-4" aria-hidden="true" />}
              />
              <AnimatedButtonLabel
                idleText="Copy link"
                activeText="Link copied!"
                isActive={linkCopied}
              />
            </span>
          </motion.button>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5">
        <motion.button
          type="button"
          data-interactive-motion-surface=""
          whileTap={reduceMotion ? undefined : { scale: 0.97 }}
          onClick={() => void copy('brief', onCopyBrief)}
          className={`relative inline-flex h-10 shrink-0 items-center gap-2 overflow-hidden whitespace-nowrap rounded-xl border px-4 text-sm font-medium transition-colors ${FOCUS_STYLES} ${
            briefCopied
              ? 'border-[#1F4D3A] bg-[#1F4D3A]/10 text-[#1F4D3A]'
              : 'border-[#14352A]/15 bg-[#F7F1E3] text-[#14352A] hover:border-[#1F4D3A]/40 hover:bg-[#EFE6D0]'
          }`}
        >
          {briefCopied && !reduceMotion && (
            <motion.span
              key={`brief-ring-${feedbackSequence}`}
              aria-hidden="true"
              initial={{ opacity: 0.45, scale: 0.4 }}
              animate={{ opacity: 0, scale: 2.2 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 m-auto h-8 w-8 rounded-full bg-[#1F4D3A]/20"
            />
          )}
          <span className="relative z-10 inline-flex min-w-0 items-center gap-1.5">
            <IconSwap
              done={briefCopied}
              reduceMotion={!!reduceMotion}
              idle={<Copy className="h-4 w-4" aria-hidden="true" />}
            />
            <AnimatedButtonLabel
              idleText="Copy brief"
              activeText="Brief copied"
              isActive={briefCopied}
            />
          </span>
        </motion.button>
        {onDownloadDocx && (
          <DownloadSavedButton
            label="Download .docx"
            pendingLabel="Preparing Word brief…"
            onDownload={onDownloadDocx}
            disabled={exportingWord}
          />
        )}
        {onDownloadJson && (
          <DownloadSavedButton
            label="Download .json"
            onDownload={onDownloadJson}
          />
        )}
        <DownloadSavedButton
          label="Download .md"
          onDownload={onDownloadMarkdown}
          variant="dark"
          idleIcon={<FileText className="h-4 w-4" aria-hidden="true" />}
        />
      </div>
    </div>
  );
}

function IconSwap({
  done,
  reduceMotion,
  idle,
}: {
  done: boolean;
  reduceMotion: boolean;
  idle: ReactNode;
}) {
  return (
    <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden" aria-hidden="true">
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.span
            key="done"
            initial={reduceMotion ? false : { opacity: 0, scale: 0.7, rotate: -12 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
            transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 20 }}
            className="inline-flex"
          >
            <Check className="h-4 w-4" />
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
            transition={{ duration: reduceMotion ? 0 : 0.15 }}
            className="inline-flex"
          >
            {idle}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

function DownloadSavedButton({
  label,
  pendingLabel,
  onDownload,
  disabled = false,
  variant = 'light',
  idleIcon = <Download className="h-4 w-4" aria-hidden="true" />,
}: {
  label: string;
  pendingLabel?: string;
  onDownload: () => boolean | Promise<boolean>;
  disabled?: boolean;
  variant?: 'light' | 'dark';
  idleIcon?: ReactNode;
}) {
  const reduceMotion = useReducedMotion() ?? false;
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const savedTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (savedTimer.current !== null) window.clearTimeout(savedTimer.current);
    },
    [],
  );

  const showSaved = () => {
    if (savedTimer.current !== null) window.clearTimeout(savedTimer.current);
    setSaved(true);
    savedTimer.current = window.setTimeout(() => {
      savedTimer.current = null;
      setSaved(false);
    }, 1600);
  };

  const handleClick = () => {
    if (disabled || pending || saved) return;
    const result = onDownload();

    if (typeof result === 'boolean') {
      if (result) showSaved();
      return;
    }

    setPending(true);
    void result.then((success) => {
      setPending(false);
      if (success) showSaved();
    });
  };

  const buttonStyle =
    variant === 'dark'
      ? 'bg-[#1F4D3A] text-[#F7F1E3] hover:bg-[#14352A]'
      : 'border border-[#14352A]/15 bg-[#F7F1E3] text-[#14352A] hover:border-[#1F4D3A]/40 hover:bg-[#EFE6D0]';

  return (
    <motion.button
      type="button"
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
      onClick={handleClick}
      className={`relative inline-flex h-10 shrink-0 items-center gap-2 overflow-hidden whitespace-nowrap rounded-xl px-4 text-sm font-medium transition-colors disabled:cursor-wait disabled:opacity-60 ${FOCUS_STYLES} ${buttonStyle}`}
    >
      <span className="relative z-10 inline-flex min-w-0 items-center gap-2">
        <span
          className={`relative inline-flex h-4 w-4 shrink-0 items-center justify-center ${
            variant === 'dark' ? 'text-[#8FD3A8]' : 'text-[#1A3C2B]'
          }`}
        >
          <IconSwap done={saved} reduceMotion={reduceMotion} idle={idleIcon} />
        </span>
        <AnimatedButtonLabel
          idleText={pending ? pendingLabel ?? label : label}
          activeText="Saved!"
          isActive={saved}
        />
      </span>
    </motion.button>
  );
}
