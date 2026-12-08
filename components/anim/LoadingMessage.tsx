'use client';

export function LoadingMessage() {
  return (
    <div className="flex min-h-[18rem] items-center justify-center border border-neutral-300 bg-[#f7f5ef] p-6 text-sm text-neutral-700" aria-label="Loading example" aria-live="polite">
      <div className="w-full max-w-xs space-y-3">
        <div className="h-2 w-2/5 rounded-full bg-neutral-400" aria-hidden="true" />
        <div className="h-2 w-full rounded-full bg-neutral-300" aria-hidden="true" />
        <div className="h-2 w-4/5 rounded-full bg-neutral-300" aria-hidden="true" />
        <p>Preparing your preview…</p>
      </div>
    </div>
  );
}
