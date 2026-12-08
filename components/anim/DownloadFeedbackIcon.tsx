/** Only the arrow moves; the tray and button keep their positions. */
export function DownloadFeedbackIcon({ sequence, className = 'h-4 w-4' }: { sequence: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`lucide lucide-download shrink-0 ${className}`} aria-hidden="true">
      <g key={sequence} className={sequence > 0 ? 'rhea-download-arrow' : undefined}>
        <path d="M12 3v12m-5-5 5 5 5-5" />
      </g>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    </svg>
  );
}
