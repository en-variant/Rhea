import type { RegionId } from '@/lib/schemas';

interface MiniPageProps {
  targetRegion: RegionId;
  registerRegion: (region: RegionId, node: HTMLDivElement | null) => void;
}

const regions: Array<{ id: RegionId; label: string }> = [
  { id: 'header', label: 'Header' },
  { id: 'hero', label: 'Hero' },
  { id: 'content', label: 'Content' },
  { id: 'form', label: 'Form' },
  { id: 'footer', label: 'Footer' },
];

function Bar({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`block rounded-sm bg-neutral-400 ${className}`} />;
}

export function MiniPage({ targetRegion, registerRegion }: MiniPageProps) {
  return (
    <div className="relative w-[360px] space-y-3 bg-[#f7f5ef] p-3 text-neutral-800" aria-label="Typical website page">
      {regions.map(({ id, label }) => (
        <div
          key={id}
          ref={(node) => registerRegion(id, node)}
          data-region={id}
          className={`w-full border bg-white p-3 ${id === targetRegion ? 'border-2 border-dotted border-[#1F4D3A]' : 'border-neutral-300'}`}
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wide text-neutral-600">{label}</span>
            {id === 'header' && <Bar className="h-4 w-10" />}
          </div>
          {id === 'header' && (
            <div className="flex items-center justify-between gap-3">
              <Bar className="h-5 w-12" />
              <div className="flex flex-1 items-center justify-end gap-2">{[1, 2, 3, 4].map((n) => <Bar key={n} className="h-1.5 w-8" />)}</div>
              <Bar className="h-5 w-12 border border-neutral-500 bg-neutral-200" />
            </div>
          )}
          {id === 'hero' && (
            <div className="space-y-3 py-2">
              <Bar className="h-4 w-4/5" />
              <Bar className="h-3 w-3/5" />
              <Bar className="h-6 w-20 border border-neutral-500 bg-neutral-200" />
            </div>
          )}
          {id === 'content' && (
            <div className="grid grid-cols-3 gap-2 py-1">
              {[1, 2, 3].map((n) => (
                <div key={n} className="space-y-2 border border-neutral-300 bg-[#f7f5ef] p-2">
                  <Bar className="h-8 w-full bg-neutral-300" />
                  <Bar className="h-2 w-4/5" />
                  <Bar className="h-2 w-3/5" />
                </div>
              ))}
            </div>
          )}
          {id === 'form' && (
            <div className="space-y-2 py-1">
              <Bar className="h-6 w-full border border-neutral-300 bg-white" />
              <Bar className="h-6 w-full border border-neutral-300 bg-white" />
              <Bar className="h-6 w-16 border border-neutral-500 bg-neutral-200" />
            </div>
          )}
          {id === 'footer' && (
            <div className="flex items-center gap-3 py-2">{[1, 2, 3, 4].map((n) => <Bar key={n} className="h-1.5 w-10" />)}</div>
          )}
        </div>
      ))}
    </div>
  );
}
