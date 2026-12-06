import type { RegionId } from '@/lib/schemas';
import { BrowserBar, Picture } from './examples/PreviewVisuals';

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

export function MiniPage({ targetRegion, registerRegion }: MiniPageProps) {
  return (
    <div className="relative w-[360px] overflow-hidden rounded-xl border border-neutral-300 bg-white text-neutral-800 shadow-lg" aria-label="Typical website page">
      <BrowserBar />
      <div className="p-3">
        {regions.map(({ id, label }) => (
          <div key={id} ref={(node) => registerRegion(id, node)} data-region={id}
            className={`relative mb-1 rounded-md border p-3 ${id === targetRegion ? 'border-neutral-600 bg-neutral-50 ring-1 ring-neutral-700' : 'border-transparent'}`}>
            <p className="mb-2 text-[9px] font-medium uppercase tracking-[0.18em] text-neutral-500">{label}</p>
            {id === 'header' && <div className="flex items-center justify-between text-[10px]"><strong className="text-sm tracking-tight">EXAMPLE.</strong><span>Home　About　Contact</span></div>}
            {id === 'hero' && <div className="grid grid-cols-2 items-center gap-3"><div><p className="text-lg font-semibold leading-tight">A clear first impression.</p><p className="mt-2 text-[10px] text-neutral-600">Introduce the idea and guide visitors.</p><span className="mt-3 inline-block rounded bg-neutral-800 px-3 py-2 text-[10px] text-white">Learn more</span></div><Picture className="h-28" /></div>}
            {id === 'content' && <div className="grid grid-cols-3 gap-2">{['Discover', 'Explore', 'Learn'].map((name, i) => <div key={name} className="rounded border border-neutral-200 p-1.5"><Picture variant={i === 1 ? 'architecture' : 'landscape'} className="h-12" /><p className="mt-2 text-[10px] font-medium">{name}</p><div className="mt-1 h-1 w-4/5 rounded bg-neutral-300" /></div>)}</div>}
            {id === 'form' && <div className="space-y-2"><p className="text-sm font-semibold">Get in touch</p><div className="grid grid-cols-2 gap-2">{['Name', 'Email'].map((name) => <span key={name} className="rounded border border-neutral-300 p-2 text-[10px] text-neutral-500">{name}</span>)}</div><span className="block rounded border border-neutral-300 p-2 text-[10px] text-neutral-500">Message</span><span className="inline-block rounded bg-neutral-800 px-3 py-1.5 text-[10px] text-white">Send</span></div>}
            {id === 'footer' && <div className="flex items-center justify-between border-t border-neutral-200 pt-2 text-[10px]"><strong>EXAMPLE.</strong><span>About　Contact</span></div>}
          </div>
        ))}
      </div>
    </div>
  );
}
