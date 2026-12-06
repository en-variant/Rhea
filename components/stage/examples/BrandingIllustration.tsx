import type { ReactNode } from 'react';
import { BrowserBar } from './PreviewVisuals';
import branding from '@/data/branding.json';
import type { IllustrationFrame } from '@/lib/preview/illustrations';
import type { ChecklistOption, ChecklistTopic } from '@/lib/schemas';

const card = 'min-w-0 overflow-hidden rounded-lg border border-neutral-200 bg-white p-3 text-neutral-900';
const label = 'text-[10px] font-medium uppercase tracking-wider text-neutral-600';
const caption = 'text-[11px] leading-relaxed text-neutral-600';
type MarkKind = 'geometric' | 'badge' | 'emblem' | 'sketch' | 'refined';

function Mark({ kind = 'geometric', className = 'size-12', name, revision = 1 }: { kind?: MarkKind; className?: string; name?: string; revision?: number }) {
  return <svg viewBox="0 0 80 80" className={`${className} shrink-0`} role={name ? 'img' : undefined} aria-label={name} aria-hidden={name ? undefined : true} data-mark={kind} fill="none">
    {kind === 'geometric' && <path fill="currentColor" fillRule="evenodd" d={revision === 0 ? "M40 5 75 40 40 75 5 40Z M40 17 17 40 40 63 63 40Z M40 27 53 40 40 53 27 40Z" : revision === 1 ? "M40 5 75 40 40 75 5 40Z M40 20 20 40 40 60 60 40Z M40 29 51 40 40 51 29 40Z" : "M40 7 73 40 40 73 7 40Z M40 22 22 40 40 58 58 40Z M40 31 49 40 40 49 31 40Z"}/>}
    {kind === 'badge' && <g stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round">
      <circle cx="40" cy="40" r="34"/><circle cx="40" cy="40" r="29" strokeDasharray="2 3"/>
      <path d="M18 48 32 27 42 41 49 30 63 48Z M18 53H62 M24 58H56"/>
      <circle cx="51" cy="22" r="4" fill="currentColor" stroke="none"/>
    </g>}
    {kind === 'emblem' && <g stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round">
      <path d="M40 6C30 13 18 16 12 17V39C12 56 25 67 40 74 55 67 68 56 68 39V17C58 16 48 12 40 6Z"/>
      <path d="M40 15 58 23V39C58 50 51 60 40 65 29 60 22 50 22 39V23Z"/>
      <path d="M40 51V30M40 44C28 43 26 34 27 29 37 30 40 36 40 44ZM40 39C52 38 54 29 53 24 44 26 40 31 40 39Z" fill="currentColor"/>
    </g>}
    {(kind === 'sketch' || kind === 'refined') && <g stroke="currentColor" strokeWidth={kind === 'sketch' ? 1.6 : 3} strokeLinejoin="round" strokeLinecap="round">
      {kind === 'sketch' ? <>
        <path d="M39 8C57 5 72 22 71 40S56 72 39 71 9 56 9 38 23 10 39 8Z" strokeDasharray="3 1"/>
        <path d="M22 51 39 18 57 50 22 51Z M31 56 50 55 M40 27 40 50"/>
        <path d="M40 3V77M3 40H77M15 15 65 65" stroke="#b5b5b5" strokeDasharray="2 3" strokeWidth="1"/>
      </> : <><circle cx="40" cy="40" r="32"/><path d="M22 50 40 18 58 50Z M30 57H50 M40 27V50"/></>}
    </g>}
  </svg>;
}

function Lockup({ kind = 'geometric', variant = 'primary', tagline = false, name = 'EXAMPLE.', compact = false }: {
  kind?: MarkKind; variant?: 'primary' | 'stacked' | 'horizontal' | 'icon' | 'monochrome'; tagline?: boolean; name?: string; compact?: boolean;
}) {
  const vertical = variant === 'stacked';
  const inverse = variant === 'monochrome';
  return <div data-logo-variant={variant} className={`flex min-w-0 items-center justify-center gap-2 text-center ${vertical ? 'flex-col' : 'flex-row'} ${inverse ? 'rounded-md bg-neutral-900 p-3 text-white' : 'text-neutral-900'}`}>
    <Mark kind={kind} className={compact || variant === 'horizontal' ? 'size-6' : vertical ? 'size-14' : 'size-10'}/>
    {variant !== 'icon' && <div className="min-w-0 text-left"><p className={`break-words font-bold leading-tight ${compact ? 'text-[10px]' : variant === 'horizontal' ? 'text-xs tracking-wide' : 'text-base tracking-tight'}`}>{name}</p>
      {tagline && <p className="mt-1 text-[9px] leading-tight text-inherit">Example tagline</p>}
    </div>}
  </div>;
}

function Tiles({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,140px),1fr))] gap-2">{children}</div>;
}
function Tile({ title, children, note }: { title: string; children: ReactNode; note?: string }) {
  return <div className={card}><p className={label}>{title}</p><div className="my-3 flex min-h-16 items-center justify-center">{children}</div>{note && <p className={caption}>{note}</p>}</div>;
}

function Placement({ items, kind = 'geometric', tagline = false, name }: { items: string[]; kind?: MarkKind; tagline?: boolean; name?: string }) {
  return <Tiles>{items.map(item => <Tile key={item} title={item}>
    <div className="w-full" data-placement={item}>
      {item === 'Website header' ? <div className="overflow-hidden rounded-md border border-neutral-300 bg-white"><BrowserBar/><div className="flex flex-wrap items-center justify-between gap-2 p-2"><Lockup kind={kind} compact tagline={tagline} name={name}/><span className="text-[9px] text-neutral-600">Home · About</span></div><div className="mx-2 mb-2 h-7 rounded bg-neutral-100"/></div>
      : item === 'Profile icon' ? <div className="flex items-center gap-2 rounded-lg border border-neutral-200 p-2"><div className="grid size-14 shrink-0 place-items-center rounded-full bg-neutral-100"><Mark kind={kind} className="size-9"/></div><div className="min-w-0"><p className="text-xs font-bold">{name ?? 'Example'}</p><p className="text-[10px] text-neutral-500">@example</p></div></div>
      : item === 'Slide cover' ? <div className="aspect-[16/9] rounded border border-neutral-300 bg-neutral-100 p-3"><Lockup kind={kind} compact/><p className="mt-3 text-center text-xs font-semibold">Company presentation</p><div className="mx-auto mt-1 h-1 w-1/3 rounded bg-neutral-400"/></div>
      : item === 'Print stamp' ? <div className="mx-auto grid aspect-square w-28 place-content-center rounded-full border-2 border-neutral-700 bg-neutral-50 p-3"><Lockup kind={kind} variant={tagline ? 'stacked' : 'icon'} tagline={tagline} name={name} compact/></div>
      : item === 'Packaging' ? <div className="grid place-items-center rounded-md bg-neutral-200 p-5"><div className="relative grid h-28 w-24 place-items-center border border-neutral-400 bg-neutral-50 shadow-md" style={{transform:'skewY(-4deg)'}}><span aria-hidden="true" className="absolute inset-y-0 -right-3 w-3 origin-left skew-y-[35deg] border border-neutral-400 bg-neutral-400"/><div className="absolute inset-x-0 top-2 border-t border-neutral-300"/><Lockup compact variant="stacked"/><div className="absolute bottom-3 h-1.5 w-10 bg-neutral-300"/></div></div>
      : item === 'Signage' ? <div className="relative h-32 overflow-hidden rounded-md border border-neutral-300 bg-neutral-200 p-3" style={{backgroundImage:'repeating-linear-gradient(0deg, transparent 0px, transparent 23px, #c6c6c6 24px)'}}><div className="mx-auto mt-1 flex w-4/5 items-center justify-center border-4 border-neutral-700 bg-white p-2 shadow-md"><Lockup compact/></div><div className="mx-auto mt-3 h-14 w-2/5 border-x-2 border-t-2 border-neutral-400 bg-neutral-300"/></div>
      : <div className="relative h-32 overflow-hidden rounded-md bg-neutral-200 p-3"><div className="absolute left-[12%] top-4 flex h-16 w-[72%] rotate-[-8deg] items-center justify-center rounded-sm bg-neutral-800 text-white shadow-md"><Mark className="size-9"/></div><div className="absolute bottom-3 right-[8%] flex h-16 w-[72%] rotate-[5deg] flex-col justify-center gap-1 border border-neutral-300 bg-white p-2 shadow-md"><p className="text-[10px] font-bold">EXAMPLE.</p><p className="text-[9px]">Name · Role</p><span className="h-1 w-2/3 bg-neutral-300"/></div></div>}
    </div>
  </Tile>)}</Tiles>;
}

const formatNotes: Record<string, string> = {
  SVG: 'Scalable vector graphic', PNG: 'Raster image with transparency', PDF: 'Print document',
  AI: 'Editable source artwork', EPS: 'Vector interchange file', 'Brand sheet': 'Reference for consistent usage',
};
function FileVisual({ format }: { format: string }) {
  const raster = format === 'PNG';
  const editable = format === 'AI' || format === 'EPS' || format === 'SVG';
  return <div data-file-format={format} className="w-full">
    <div className="relative flex h-24 items-center justify-center overflow-hidden rounded-md border border-neutral-300 bg-neutral-100" style={raster ? {backgroundImage:'repeating-conic-gradient(#d4d4d4 0% 25%, #fafafa 0% 50%)', backgroundSize:'14px 14px'} : undefined}>
      {editable ? <div className="relative border border-dashed border-neutral-500 p-2"><Mark className="size-12"/>{['left-0 top-0','right-0 top-0','left-0 bottom-0','right-0 bottom-0'].map(pos=><span key={pos} aria-hidden="true" className={`absolute size-1.5 border border-neutral-700 bg-white ${pos}`}/>)}{format==='AI' && <span className="absolute -right-6 top-1 flex flex-col gap-1" aria-hidden="true">{[0,1,2].map(v=><span key={v} className="h-2 w-4 border border-neutral-400 bg-white"/>)}</span>}</div>
      : raster ? <Mark className="size-14"/>
      : <div data-document-thumbnail={format} className="mt-2 flex h-16 w-16 shrink-0 flex-col items-center self-start border border-neutral-400 bg-white p-1.5 text-neutral-900 shadow-sm"><Mark className="size-5"/><p className="mt-0.5 whitespace-nowrap text-[8px] font-bold leading-none">EXAMPLE.</p>{format==='Brand sheet' ? <div className="mt-1 flex h-2 w-full"><span className="flex-1 bg-neutral-800"/><span className="flex-1 bg-neutral-400"/><span className="flex-1 bg-neutral-200"/></div> : <div className="mt-1 w-full space-y-1"><div className="h-1 bg-neutral-300"/><div className="h-1 w-2/3 bg-neutral-300"/></div>}</div>}
      <span className="absolute bottom-1 right-1 rounded bg-white px-1 py-0.5 font-mono text-[9px] font-semibold text-neutral-700">{format}</span>
    </div>
  </div>;
}
function Formats({ items, applications = false }: { items: string[]; applications?: boolean }) {
  if (applications) return <div className="space-y-2" data-format-view="applications">
    {items.map(format => <div key={format} className={card}>
      <p className={label}>{format} · {formatNotes[format]}</p>
      <div className="mt-2">
        {format === 'SVG' ? <div className="flex items-end justify-around gap-2 rounded-md bg-neutral-100 p-3"><div className="text-center"><Mark className="size-7"/><p className={caption}>Small</p></div><div className="text-center"><Mark className="size-20"/><p className={caption}>Large</p></div></div>
          : format === 'PNG' ? <div className="grid grid-cols-2 gap-2"><div className="grid h-20 place-items-center rounded-md bg-neutral-100"><Mark className="size-12"/></div><div className="grid h-20 place-items-center rounded-md bg-neutral-400"><Mark className="size-12"/></div></div>
          : format === 'AI' || format === 'EPS' || format === 'Brand sheet' ? <FileVisual format={format}/>
          : <div className="flex items-center justify-center rounded-md bg-neutral-200 p-3"><div className="w-24 border border-neutral-300 bg-white p-2 shadow-md"><Lockup compact variant="stacked"/><p className="mt-2 border-t border-neutral-200 pt-1 text-[9px]">Print layout</p></div></div>}
      </div>
      <p className={`mt-2 ${caption}`}>{format === 'SVG' ? 'The same vector stays sharp at different sizes.' : format === 'PNG' ? 'Transparent background allows placement on different surfaces.' : formatNotes[format]}</p>
    </div>)}
    <p className={caption}>Example uses of the selected file formats; no files are generated here.</p>
  </div>;
  return <><Tiles>{items.map(format => <Tile key={format} title={format} note={formatNotes[format]}><FileVisual format={format}/></Tile>)}</Tiles>
    <p className={`mt-2 ${caption}`}>Illustrative file samples, not downloadable project assets.</p></>;
}

const shades = ['#292929','#737373','#c4c4c4','#f4f4f4'];
function Palette({ fresh, specification }: { fresh: boolean; specification: boolean }) {
  const roles = fresh ? ['Primary','Accent','Neutral 1','Neutral 2'] : ['Existing shade 1','Existing shade 2','Refined neutral'];
  return <div className="space-y-3">
    {specification && !fresh ? <div className={card}><div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
      <div><p className={label}>Supplied preferences</p><div className="mt-2 flex h-10 gap-1">{shades.slice(0,2).map(s=><span key={s} className="flex-1 rounded border border-neutral-300" style={{background:s}}/>)}</div><p className={caption}>Client values: to be supplied</p></div>
      <span aria-hidden="true">→</span><div><p className={label}>Agreed values</p><div className="mt-2 flex h-10 gap-1">{['#303030','#686868','#e8e8e8'].map(s=><span key={s} className="flex-1 rounded border border-neutral-300" style={{background:s}}/>)}</div><p className={caption}>Hex codes: to be refined</p></div>
    </div></div> : specification && fresh ? <div className={card}><p className={label}>Role specification</p><div className="mt-2 divide-y divide-neutral-200">{roles.map((role,i)=><div key={role} className="flex items-center gap-2 py-2"><span className="size-8 shrink-0 rounded border border-neutral-300" style={{background:shades[i]}}/><div><p className="text-xs font-semibold">{role}</p><p className={caption}>{['Main brand mark','Highlights and emphasis','Supporting surfaces','Backgrounds'][i]} · Hex to be agreed</p></div></div>)}</div></div> : <Tiles>{roles.map((role,i)=><div key={role} className={card}><div className="h-14 rounded-md border border-neutral-300" style={{background:shades[i]}}/><p className="mt-2 text-xs font-semibold">{role}</p><p className={caption}>{fresh ? ['Main brand mark','Highlights and emphasis','Supporting surfaces','Backgrounds'][i] : 'Illustrative grayscale placeholder'}</p></div>)}</Tiles>}
    <div className={card}><p className={label}>Example application</p><div className="mt-2 overflow-hidden rounded-md border border-neutral-300" data-palette-application={fresh?'new-roles':'existing-preferences'}><div className="bg-neutral-100 p-3"><Lockup compact/><div className="mt-2 h-1 w-1/2 rounded bg-neutral-400"/></div><div className="flex items-center gap-2 bg-white p-3"><span className="rounded bg-neutral-800 px-3 py-1 text-[10px] text-white">Primary action</span><span className="rounded bg-neutral-500 px-2 py-1 text-[10px] text-white">Accent</span><span className="text-[10px] text-neutral-500">Neutral surface</span></div></div></div>
    <p className={caption}>Grayscale demonstrates roles only. Actual colours and hex codes remain a client decision.</p>
  </div>;
}

function Timeline({ standard, review, steps }: { standard: boolean; review: boolean; steps: string[] }) {
  return <div className="space-y-3" data-first-review={standard?'2–3 weeks':'5–7 days'}>
    {review ? <><Tiles><Tile title="First concepts"><Lockup variant="stacked"/></Tile><Tile title="Client review"><div className="w-full space-y-2"><div className="rounded bg-neutral-100 p-2 text-xs">Review proposed direction</div><div className="rounded bg-neutral-100 p-2 text-xs">Share feedback</div></div></Tile></Tiles><p className={caption}>The agreed target is the first concept review, not final files or project completion.</p></> : <div className={card}><div className="flex justify-between text-xs font-semibold"><span>Start</span><span>{standard?'2–3 weeks':'5–7 days'}</span></div><div className="my-3 grid gap-1" style={{gridTemplateColumns:`repeat(${steps.length}, minmax(0, 1fr))`}}>{steps.map((step,i)=><div key={step} className={`h-2 rounded ${i===steps.length-1?'bg-neutral-800':'bg-neutral-300'}`}/>)}</div><ol className="space-y-2">{steps.map((step,i)=><li key={step} className={`flex items-center gap-2 rounded-md p-2 text-xs ${i===steps.length-1?'border border-neutral-600 bg-neutral-100 font-semibold':'bg-neutral-50'}`}><span className="font-mono text-neutral-500">{i+1}</span>{step}</li>)}</ol></div>}
    <p className={caption}>Revision and final handover dates are agreed separately.</p>
  </div>;
}

function Revisions({ multiple, feedback }: { multiple: boolean; feedback: boolean }) {
  const rounds = multiple ? ['Concepts','Round 1','Round 2','Round 3','Round 4'] : ['Chosen concept','Round 1','Round 2'];
  return <div className="space-y-2" data-revision-scope={multiple?'across-concepts':'chosen-concept'}>
    {feedback ? <div className={card}><p className={label}>{multiple?'Compare directions and refine':'Refine the agreed direction'}</p><div className="my-3 grid grid-cols-2 gap-2"><Lockup kind="geometric" variant="stacked"/><Lockup kind={multiple?'emblem':'geometric'} variant="horizontal"/></div><p className={caption}>{multiple?'Feedback can address different concepts as agreed.':'Feedback focuses on spacing, curves and details within the chosen concept.'}</p></div>
    : <ol className="space-y-2">{rounds.map((round,i)=><li key={round} className={`${card} flex items-center justify-between gap-2`} data-revision-round={i}><div className="min-w-0"><p className="text-xs font-semibold">{round}</p><p className={caption}>{i===0?(multiple?'Compare concepts':'Agree one concept'): multiple?(i>=3?'If needed, within agreed limit':'Review and adjust') : i===1?'Adjust spacing':'Refine lockup'}</p></div><div className="flex shrink-0 items-center gap-1"><Mark kind="geometric" revision={Math.min(i,2)} className="size-10"/>{multiple&&<Mark kind={i>=3?'badge':'emblem'} className="size-9"/>}{!multiple&&i===2&&<span className="text-[10px] font-bold tracking-wide">EXAMPLE.</span>}</div></li>)}</ol>}
    <p className={caption}>{multiple?'Up to four rounds, not four mandatory rounds.':'Two rounds on the same selected concept.'} Illustrative changes only.</p>
  </div>;
}

/** Exact title matching prevents shared topic IDs (deadline, revisions) from affecting website previews. */
export function brandingGraphic(topic: ChecklistTopic, option: ChecklistOption, frame: IllustrationFrame): ReactNode | null {
  const entry = branding.find(t => t.id===topic.id && t.options.some(o=>o.id===option.id && o.title===option.title));
  if (!entry) return null;
  const b = option.id==='B';
  switch (entry.id) {
    case 'logo_variations':
      if (frame.label==='Placement') return <Placement items={frame.items}/>;
      return <Tiles>{frame.items.map(item=><Tile key={item} title={item} note={item==='Monochrome'?'Single-ink version':item==='Horizontal'?'Compact wide lockup':item==='Stacked'?'Vertical arrangement':item==='Icon'||item==='Square icon'?'Symbol without lettering':'Main brand lockup'}><div className="w-full"><Lockup variant={item==='Monochrome'?'monochrome':item==='Horizontal'?'horizontal':item==='Stacked'?'stacked':item==='Icon'||item==='Square icon'?'icon':'primary'}/></div></Tile>)}</Tiles>;
    case 'file_formats':
      return <Formats items={b?['AI','EPS','SVG','PNG','PDF','Brand sheet']:['SVG','PNG','PDF']} applications={frame.label==='Use cases'}/>;
    case 'colour_palette':
      return <Palette fresh={b} specification={frame.label==='Specification'}/>;
    case 'style_direction':
      if (!b) return null;
      if (frame.label==='Placement') return <Placement items={frame.items} kind="badge"/>;
      return <Tiles><Tile title="Illustrated badge" note="Circular illustrated composition"><Mark kind="badge" className="size-24" name="Illustrated badge sample"/></Tile><Tile title="Custom emblem" note="Distinct shield-shaped illustrated composition"><Mark kind="emblem" className="size-24" name="Custom emblem sample"/></Tile></Tiles>;
    case 'name_tagline':
      return frame.label==='Placement' ? <Placement items={frame.items} tagline={b} name="EXAMPLE NAME"/> : null;
    case 'deadline':
      return <Timeline standard={b} review={frame.label==='Review'} steps={frame.items}/>;
    case 'usage_medium':
      if (frame.label==='Applications') return <Placement items={frame.items}/>;
      return <Formats items={frame.items}/>;
    case 'existing_assets':
      if (!b || frame.label!=='Starting point') return null;
      return <div className="space-y-2"><Tiles><Tile title="Existing sketch" note="Rough source with construction guides"><Mark kind="sketch" name="Existing circular triangle sketch" className="size-24"/></Tile><Tile title="Refined vector" note="Clean curves and aligned geometry"><Mark kind="refined" name="Refined circular triangle vector" className="size-24"/></Tile></Tiles><p className={caption}>The same underlying mark is retained. This is an illustrative before-and-after, not a client asset.</p></div>;
    case 'revisions':
      return <Revisions multiple={b} feedback={frame.label==='Feedback'}/>;
    default:
      return null;
  }
}
