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

type ActionKey = 'link' | 'brief' | 'markdown';

interface BriefActionBarProps {
  onCopyLink: () => Promise<boolean>;
  onCopyBrief: () => Promise<boolean>;
  onDownloadMarkdown: () => void;
  onDownloadDocx?: () => Promise<void>;
  onDownloadJson?: () => void;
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

  function download(action: 'markdown', callback: () => void) {
    actionAttempt.current++;
    callback();
    showFeedback(action);
  }

  const linkCopied = activeAction === 'link';
  const briefCopied = activeAction === 'brief';
  const markdownSaved = activeAction === 'markdown';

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
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <IconSwap
                done={linkCopied}
                reduceMotion={!!reduceMotion}
                idle={<Link2 className="h-4 w-4" aria-hidden="true" />}
              />
              <span>{linkCopied ? 'Link copied!' : 'Copy link'}</span>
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
          <span className="relative z-10 inline-flex items-center gap-1.5">
            <IconSwap
              done={briefCopied}
              reduceMotion={!!reduceMotion}
              idle={<Copy className="h-4 w-4" aria-hidden="true" />}
            />
            <span>{briefCopied ? 'Brief copied' : 'Copy brief'}</span>
          </span>
        </motion.button>
        {onDownloadDocx && (
          <button type="button" disabled={exportingWord} onClick={() => void onDownloadDocx()} className={`inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-forest/20 bg-cream px-4 text-sm font-medium text-forestDeep hover:bg-creamSoft disabled:opacity-50 ${FOCUS_STYLES}`}>
            <Download className="h-4 w-4" aria-hidden="true" />
            {exportingWord ? 'Preparing Word brief…' : 'Download .docx'}
          </button>
        )}
        {onDownloadJson && (
          <button type="button" onClick={onDownloadJson} className={`inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-forest/20 bg-cream px-4 text-sm font-medium text-forestDeep hover:bg-creamSoft ${FOCUS_STYLES}`}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Download .json
          </button>
        )}
        <DownloadButton
          action="markdown"
          active={markdownSaved}
          reduceMotion={!!reduceMotion}
          sequence={feedbackSequence}
          label="Download .md"
          extension=".md"
          idleIcon={<FileText className="h-4 w-4" aria-hidden="true" />}
          onClick={() => download('markdown', onDownloadMarkdown)}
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
    <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">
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

function DownloadButton({
  action,
  active,
  reduceMotion,
  sequence,
  label,
  extension,
  idleIcon,
  onClick,
}: {
  action: 'markdown';
  active: boolean;
  reduceMotion: boolean;
  sequence: number;
  label: string;
  extension: string;
  idleIcon: ReactNode;
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      data-interactive-motion-surface=""
      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
      onClick={onClick}
      className={`relative inline-flex h-10 shrink-0 items-center gap-2 overflow-hidden whitespace-nowrap rounded-xl px-4 text-sm font-medium transition-colors ${FOCUS_STYLES} ${
        active
          ? 'bg-[#14352A] text-[#F7F1E3]'
          : 'bg-[#1F4D3A] text-[#F7F1E3] hover:bg-[#14352A]'
      }`}
    >
      {active && !reduceMotion && (
        <motion.span
          key={`${action}-progress-${sequence}`}
          aria-hidden="true"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: 'left' }}
          className="absolute bottom-0 left-0 right-0 z-20 h-0.5 bg-[#D9A441]"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-2">
        <span className="relative inline-flex h-4 w-4 items-center justify-center">
          <IconSwap done={active} reduceMotion={reduceMotion} idle={idleIcon} />
          {active && !reduceMotion && (
            <motion.span
              key={`${action}-drop-${sequence}`}
              aria-hidden="true"
              initial={{ y: 0, opacity: 1, scale: 1 }}
              animate={{ y: 12, opacity: 0, scale: 0.75 }}
              transition={{ duration: 0.45, ease: 'easeIn' }}
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center gap-0.5"
            >
              <Download className="rhea-download-arrow h-3.5 w-3.5 text-[#FEF08A]" />
              <span className="rounded-full bg-[#FEF08A] px-1 font-mono text-[8px] leading-3 text-[#14352A]">
                {extension}
              </span>
            </motion.span>
          )}
        </span>
        <span>{active ? 'Saved!' : label}</span>
      </span>
    </motion.button>
  );
}
