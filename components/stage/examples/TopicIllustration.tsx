'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowRight, CalendarDays, Check, FileText, Globe, MapPin, Monitor, Smartphone, Tablet } from 'lucide-react';
import type { ChecklistOption, ChecklistTopic } from '@/lib/schemas';
import { illustrationFrames, type IllustrationFrame } from '@/lib/preview/illustrations';
import { BrowserBar, Picture } from './PreviewVisuals';
import { brandingGraphic } from './BrandingIllustration';
import { MediaAssetIllustration } from './MediaAssetIllustration';
import { BudgetIllustration, isWebsiteBudgetOption } from './BudgetIllustration';
import { SemanticActionButton } from '@/components/anim/SemanticActionButton';

const button = 'rounded-md border border-neutral-400 bg-white px-3 py-2 text-xs font-medium text-neutral-800 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-800';
const surface = 'rounded-lg border border-neutral-200 bg-white p-3';
const tiny = 'text-[10px] font-medium uppercase tracking-wider text-neutral-500';

function Mark({ detailed = false, small = false }: { detailed?: boolean; small?: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 64 64" className={small ? 'size-8 shrink-0' : 'size-16 shrink-0'}>
    {detailed ? <><circle cx="32" cy="32" r="28" fill="none" stroke="#262626" strokeWidth="2" /><circle cx="32" cy="32" r="23" fill="none" stroke="#737373" strokeDasharray="2 3" /><path d="M17 39 32 12 47 39H17zm6 6h18M32 19v20" fill="none" stroke="#262626" strokeWidth="2.5" /></> : <><path d="M32 5 59 32 32 59 5 32Z" fill="#262626" /><path d="M32 16 48 32 32 48 16 32Z" fill="#fafafa" /><path d="M32 23 41 32 32 41 23 32Z" fill="#262626" /></>}
  </svg>;
}

function SamplePage({ heading = 'Example website', compact = false, tablet = false }: { heading?: string; compact?: boolean; tablet?: boolean }) {
  return <div className="min-w-0 overflow-hidden rounded-lg border border-neutral-300 bg-white shadow-sm">
    <BrowserBar />
    <div className={`grid items-center gap-2 p-3 ${compact ? 'grid-cols-1' : tablet ? 'grid-cols-[minmax(0,2fr)_minmax(0,1fr)]' : 'grid-cols-2'}`}>
      <div className="min-w-0"><span className={tiny}>EXAMPLE.</span><p className="mt-1 break-words text-base font-semibold leading-tight">{heading}</p><div aria-hidden="true" className="mt-2 h-1.5 w-3/4 rounded bg-neutral-300" /><div aria-hidden="true" className="mt-1 h-1.5 w-1/2 rounded bg-neutral-200" /></div>
      <Picture className={tablet ? "h-14" : "h-20"} />
    </div>
  </div>;
}

interface EditorState {
  draft: string;
  headline: string;
}

function EditableExample({ editable, previewOnly, editor, setEditor }: {
  editable: boolean; previewOnly: boolean; editor: EditorState; setEditor: (value: EditorState) => void;
}) {
  return <div className="space-y-3">
    {editable && !previewOnly && <div className={surface}>
      <label className="block text-xs font-medium">Sample page headline<input value={editor.draft} onChange={(e)=>setEditor({...editor,draft:e.target.value})} maxLength={80} className="mt-2 block w-full rounded-md border border-neutral-400 bg-white px-2 py-2 text-sm" /></label>
      <button type="button" className={`mt-2 ${button}`} onClick={()=>setEditor({...editor,headline:editor.draft.trim() || 'Example website'})}>Preview edit</button>
    </div>}
    {editable && previewOnly && <p className="rounded-md border border-neutral-300 bg-neutral-100 p-3 text-xs"><strong>Page preview</strong><br/>This is how the latest previewed headline appears to a visitor.</p>}
    <SamplePage heading={editor.headline} />
    {editable && <p className="text-xs text-neutral-600">Local simulation. Nothing is published.</p>}
  </div>;
}

function LanguageExample({ multiple }: { multiple: boolean }) {
  const [language,setLanguage] = useState('English');
  return <div className="space-y-2">{multiple && <div className="flex items-center gap-2"><Globe className="size-4" aria-hidden="true"/>{['English','Kannada'].map(v=><button type="button" key={v} aria-pressed={language===v} className={button} onClick={()=>setLanguage(v)}>{v}</button>)}</div>}<SamplePage heading={language==='Kannada' ? 'ನಮಸ್ಕಾರ' : 'Welcome'} /><p className="text-xs text-neutral-600">{multiple ? 'Illustrative translated content; actual languages are agreed separately.' : 'One set of page content; no language switcher.'}</p></div>;
}

function DeviceExample({ responsive, resized }: { responsive: boolean; resized: boolean }) {
  const [device,setDevice] = useState(resized ? 'Phone' : 'Desktop');
  const narrow = device==='Phone';
  const tablet = device==='Tablet';
  const mobileLayout = responsive && narrow;
  const tabletLayout = responsive && tablet;
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-2" role="group" aria-label="Example device">{([['Desktop',Monitor],['Tablet',Tablet],['Phone',Smartphone]] as const).map(([name,DeviceIcon])=>
      <button key={name} type="button" aria-pressed={device===name} onClick={()=>setDevice(name)} className={`${button} inline-flex items-center gap-1 ${device===name ? 'ring-1 ring-neutral-800 bg-neutral-100' : ''}`}><DeviceIcon className="size-4" aria-hidden="true"/>{name}</button>
    )}</div>
    <div role="group" aria-label={`${device} example viewport`} className="mx-auto overflow-hidden border-2 border-neutral-700 bg-neutral-800 p-1 shadow-sm" style={{width: narrow?'min(100%, 156px)':tablet?'min(100%, 240px)':'100%', maxWidth: narrow?156:tablet?240:480, aspectRatio: narrow?'9 / 19':tablet?'3 / 4':'16 / 10', borderRadius: narrow?20:tablet?12:6}}>
      <div key={device} className="h-full min-w-0 overflow-auto rounded-md bg-white" tabIndex={0} aria-label="Scrollable example website">
        <div className="min-h-full bg-white text-neutral-800" style={{width: !responsive && device!=='Desktop' ? 440 : '100%'}}>
          <header className="flex items-center justify-between gap-2 border-b border-neutral-200 p-2 text-[10px]"><strong>EXAMPLE.</strong>{mobileLayout ? <span aria-label="Collapsed navigation">☰</span> : <span>Home · About · Work</span>}</header>
          <div data-layout={mobileLayout?'phone':tabletLayout?'tablet':'desktop'} className={`grid items-center gap-2 p-2 ${mobileLayout?'grid-cols-1':tabletLayout?'grid-cols-1':'grid-cols-2'}`}>
            <div className="min-w-0"><p className="text-[9px] uppercase text-neutral-500">Welcome</p><p className="mt-1 text-sm font-semibold leading-tight">Example website</p><p className="mt-1 text-[10px]">Discover our work and services.</p><span className="mt-2 inline-block rounded bg-neutral-800 px-2 py-1 text-[9px] text-white">Explore work</span></div>
            <Picture className={mobileLayout?'h-16':tabletLayout?'h-20':'h-24'} />
          </div>
          <div className="border-t border-neutral-200 p-2"><p className="mb-2 text-xs font-semibold">Our services</p><div data-service-columns={mobileLayout?1:tabletLayout?2:3} className={`grid gap-1 ${mobileLayout?'grid-cols-1':tabletLayout?'grid-cols-2':'grid-cols-3'}`}>{['Design','Content','Support'].map(label=><div key={label} className="min-w-0 rounded border border-neutral-200 p-1 text-[9px]"><div className="mb-1 h-6 rounded bg-neutral-200"/>{label}</div>)}</div></div>
        </div>
      </div>
    </div><p className="text-xs text-neutral-600">{responsive ? 'Content rearranges to the selected screen.' : 'Desktop-first example: scroll sideways on smaller screens to see the wide layout.'}</p>
  </div>;
}

function ToolsExample({ embedded }: { embedded: boolean }) {
  const [active,setActive] = useState(embedded?'Booking':'Social profile');
  const [done,setDone] = useState(false);
  return <div className="space-y-3"><div className="flex flex-wrap gap-2">{(embedded?['Booking','Map','Newsletter']:['Social profile','Analytics']).map(v=><button key={v} type="button" className={button} aria-pressed={active===v} onClick={()=>{setActive(v);setDone(false)}}>{v}</button>)}</div><div className={surface}>
    {active==='Booking'?<><CalendarDays className="size-7 text-neutral-700" aria-hidden="true"/><p className="my-2 text-sm font-medium">Sample time slots</p><div className="flex gap-2">{['10:00','14:00'].map(v=><button type="button" key={v} className={button} onClick={()=>setDone(true)}>{v}</button>)}</div></>:active==='Map'?<div className="relative grid h-28 place-items-center rounded-lg bg-neutral-200" style={{backgroundImage:'linear-gradient(30deg, transparent 43%, white 43%, white 49%, transparent 49%), linear-gradient(120deg, transparent 56%, white 56%, white 61%, transparent 61%)'}}><button className={button} type="button" onClick={()=>setDone(true)} aria-label="Explore example map pin"><MapPin className="size-6"/></button></div>:active==='Newsletter'?<><p className="mb-2 text-sm font-medium">Sample newsletter form</p><SemanticActionButton kind="try" variant="secondary" onClick={()=>setDone(true)} label="Try sign-up"/></>:<><p className="mb-2 text-sm font-medium">{active==='Analytics'?'Example visit tracking':'Example external profile link'}</p><SemanticActionButton kind="try" variant="secondary" onClick={()=>setDone(true)} label="Try example"/></>}
    <p role="status" className="mt-2 text-xs text-neutral-600">{done?'Demo interaction only. No external service contacted.':'No live integration is connected.'}</p></div></div>;
}

function BrandAsset({ kind, index }: { kind: string; index: number }) {
  const markOnly = ['Icon', 'Square icon', 'Profile icon', 'Print stamp'].includes(kind);
  const name = <span className="text-[11px] font-bold tracking-tight">EXAMPLE.</span>;
  if (kind === 'Palette roles') return <div className="flex h-16 overflow-hidden rounded-md border border-neutral-300">{['#303030','#737373','#c4c4c4','#f4f4f4'].map(shade => <span key={shade} className="flex-1" style={{background:shade}} />)}</div>;
  if (kind === 'Typography') return <div className="rounded-md bg-neutral-100 p-2"><span className="text-2xl font-bold">Aa</span><p className="text-[10px] text-neutral-600">Title / body</p></div>;
  if (kind === 'Mini guide' || kind === 'Core files') return <div className="flex items-center gap-2 rounded-md border border-neutral-300 p-2"><FileText className="size-9"/><span className="text-xs">Reference files</span></div>;
  if (kind === 'Website header') return <div className="overflow-hidden rounded-md border border-neutral-300 bg-white"><BrowserBar/><div className="flex items-center justify-between gap-1 p-2"><Mark small/><span className="text-[9px]">Home　About</span></div><div className="mx-2 mb-2 h-8 rounded bg-neutral-100"/></div>;
  if (kind === 'Packaging') return <div className="grid place-items-center rounded-md bg-neutral-200 p-2"><div className="grid h-20 w-16 place-items-center border border-neutral-400 bg-neutral-50 shadow-md"><Mark small/>{name}</div></div>;
  if (kind === 'Business card' || kind === 'Slide cover' || kind === 'Signage') return <div className="grid aspect-[5/3] place-content-center justify-items-center rounded border border-neutral-300 bg-neutral-100"><Mark small/>{name}</div>;
  if (kind === 'Profile icon' || kind === 'Square icon') return <div className="grid place-items-center"><div className="grid aspect-square w-16 place-items-center rounded-xl bg-neutral-100"><Mark /></div></div>;
  return <div className={`flex min-h-16 flex-wrap items-center justify-center gap-1 rounded-md p-2 ${kind==='Stacked'?'flex-col':''} ${index%2?'bg-neutral-200':'bg-neutral-50'}`}>
    <Mark small detailed={kind === 'Print stamp' || kind === 'Concept 2'}/>
    {!markOnly && name}
  </div>;
}

function StyleExample({expressive, contentView, onNavigate}: {expressive:boolean; contentView:boolean; onNavigate:()=>void}) {
  return <div className="overflow-hidden rounded-lg border border-neutral-300 bg-white">
    <BrowserBar/>
    {contentView ? <div className={expressive?'space-y-3 bg-neutral-100 p-4':'space-y-4 p-5'}>
      <div className={expressive?'bg-neutral-800 p-4 text-white':'border-b border-neutral-200 pb-3'}>
        <p className={expressive?'text-[10px] uppercase tracking-widest text-neutral-300':tiny}>EXAMPLE. / CONTENT</p>
        <h4 className={expressive?'mt-2 text-2xl font-black leading-none tracking-tight':'mt-2 text-lg font-semibold tracking-tight'}>{expressive?'IDEAS IN MOTION.':'Explore our work.'}</h4>
      </div>
      <div className={expressive?'grid grid-cols-[3fr_2fr] gap-2':'grid grid-cols-2 gap-3'}>
        {['Overview','Details'].map((label,i)=><div key={label} className={expressive?'overflow-hidden rounded-md border border-neutral-300 bg-white p-2':'space-y-2'}>
          <Picture variant={i?'architecture':'landscape'} className={expressive?(i?'h-16':'h-24'):'h-16'} />
          <p className={expressive?'mt-2 text-xs font-bold uppercase tracking-tight':'text-xs font-medium'}>{label}</p>
          <div aria-hidden="true" className="mt-1 h-1.5 w-3/4 rounded bg-neutral-300"/>
        </div>)}
      </div>
    </div> : <div className={expressive?'relative grid grid-cols-2 items-center gap-2 bg-neutral-100 p-4':'space-y-4 p-7'}>
      <div className="min-w-0"><span className={tiny}>EXAMPLE.</span>
        <h4 className={`mt-3 font-semibold tracking-tight ${expressive?'text-3xl leading-none':'text-xl'}`}>{expressive?'MAKE A STATEMENT.':'Room to breathe.'}</h4>
        <p className="mt-2 text-xs text-neutral-600">Sample visual composition</p>
      </div>
      {expressive&&<div className="grid aspect-square place-items-center overflow-hidden rounded-full bg-neutral-800"><div className="size-2/3 rotate-12 border-[12px] border-neutral-200 motion-safe:animate-[pulse_3s_ease-in-out_2]"/></div>}
    </div>}
    <div className="border-t border-neutral-200 px-4 py-3"><button type="button" className="rounded-md bg-neutral-800 px-3 py-2 text-xs font-medium text-white hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-800" onClick={onNavigate}>{contentView?'Back to example home':'View example content'}</button></div>
  </div>;
}

function Graphic({frame,topic,option,editor,setEditor,onNavigate}: {frame: IllustrationFrame;topic: ChecklistTopic;option: ChecklistOption;editor: EditorState;setEditor: (value: EditorState)=>void;onNavigate:()=>void}) {
  const {graphic,items,heading} = frame;
  if (topic.id === 'media_provider' && (graphic === 'gallery' || graphic === 'layout')) {
    return <MediaAssetIllustration frame={frame} supplied={option.id === 'A'} />;
  }
  if (isWebsiteBudgetOption(topic, option) && graphic === 'layout' && frame.label === 'Scope') {
    return <BudgetIllustration key={option.id} frame={frame} custom={option.id === 'B'} />;
  }
  const brand = brandingGraphic(topic, option, frame);
  if (brand !== null) return brand;
  if (graphic==='editor'||graphic==='static') return <EditableExample editable={graphic==='editor'} previewOnly={frame.label==='Publish preview'} editor={editor} setEditor={setEditor} />;
  if (graphic==='language') return <LanguageExample multiple={option.id==='B'} />;
  if (graphic==='devices') return <DeviceExample responsive={option.id==='A'} resized={frame.label==='Resize'} />;
  if (graphic==='tools'||graphic==='links') return <ToolsExample embedded={graphic==='tools'} />;
  if (graphic==='minimal'||graphic==='expressive') return <StyleExample expressive={graphic==='expressive'} contentView={frame.label==='Content'} onNavigate={onNavigate} />;
  if(graphic==='layout') return <div className="space-y-2"><SamplePage heading={heading}/><div className="grid grid-cols-2 gap-2">{items.map((item)=><div key={item} className={surface}><span className="text-xs font-medium">{item}</span></div>)}</div></div>;
  if(graphic==='gallery') return <div className="grid grid-cols-2 gap-2">{items.map((item,i)=><div className={surface} key={item}><Picture variant={i%2?'architecture':'landscape'} className="h-20" /><p className="mt-2 text-xs font-medium">{item}</p></div>)}</div>;
  if(graphic==='flow'||graphic==='timeline') return <ol className="space-y-2">{items.map((item,i)=><li key={item} className="flex items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full border border-neutral-400 bg-white font-mono text-xs">{String(i+1).padStart(2,'0')}</span><div className={`flex-1 ${surface}`}><p className="text-xs font-semibold">{item}</p></div>{i<items.length-1&&<ArrowDown className="size-4 shrink-0 text-neutral-500" aria-hidden="true"/>}</li>)}</ol>;
  if (graphic === 'logos' || graphic === 'identity' || graphic === 'placement') {
    return <div className="grid grid-cols-2 gap-2">
      {items.map((item, i) => <div key={item} className={`flex min-h-28 flex-col justify-between gap-2 ${surface}`}>
        <span className={tiny}>{item}</span>
        <BrandAsset kind={item} index={i} />
      </div>)}
    </div>;
  }
  if (graphic === 'brandname') {
    return <div className={`flex min-h-36 items-center justify-center gap-3 ${surface}`}>
      <Mark />
      <div><p className="text-lg font-bold leading-tight tracking-tight">{items[0]}</p>
        {items[1] && <p className="mt-1 text-xs tracking-wider text-neutral-600">{items[1]}</p>}
      </div>
    </div>;
  }
  if (graphic === 'wordmark' || graphic === 'emblem' || graphic === 'refresh') {
    return <div className="space-y-2">{items.map((item, i) => <div className={`flex min-h-24 flex-wrap items-center justify-center gap-3 ${surface}`} key={item}>
      {!(graphic === 'wordmark' && i === 0) && <Mark detailed={graphic === 'emblem' || (graphic === 'refresh' && i === 0)} />}
      <div className="text-center"><p className="text-xl font-bold tracking-tight">EXAMPLE.</p><span className="text-xs text-neutral-600">{item}</span></div>
    </div>)}</div>;
  }
  if(graphic==='palette') return <div className="grid grid-cols-2 gap-2">{items.map((item,i)=><div className={surface} key={item}><div className="h-14 rounded-md border border-neutral-300" style={{background:['#303030','#737373','#c4c4c4','#f4f4f4'][i%4]}}/><p className="mt-2 text-xs font-medium">{item}</p><p className="text-[10px] text-neutral-500">Neutral role placeholder</p></div>)}</div>;
  if(graphic==='files') return <div className="grid grid-cols-2 gap-2">{items.map(item=><div key={item} className={`flex items-center gap-2 ${surface}`}><FileText className="size-7 shrink-0 text-neutral-600"/><span className="break-words font-mono text-xs font-semibold">{item}</span></div>)}</div>;
  if(graphic==='search') return <div className={surface}><div className="mb-3 flex items-center gap-2 rounded-full border border-neutral-300 p-2 text-xs"><Globe className="size-4"/> Example search</div><p className="text-[10px] text-neutral-500">example.test</p><p className="mt-1 font-semibold">{items[0]}</p><p className="mt-1 text-xs text-neutral-600">{items[1]}</p></div>;
  return <div className={surface}><div className="mb-3 flex items-center gap-2 border-b border-neutral-200 pb-2"><FileText className="size-5 text-neutral-600" aria-hidden="true"/><span className="text-sm font-semibold">{topic.topic}</span></div><ul className="space-y-2">{items.map(item=><li key={item} className="flex items-center gap-2 rounded-md bg-neutral-100 p-2 text-xs"><Check className="size-4 shrink-0 text-neutral-600" aria-hidden="true"/>{item}</li>)}</ul></div>;
}

export function TopicIllustration({topic,option}: {topic: ChecklistTopic; option: ChecklistOption}) {
  const frames = illustrationFrames(topic,option);
  const [index,setIndex] = useState(0);
  const [editor,setEditor] = useState<EditorState>({draft:'Welcome to the example',headline:'Welcome to the example'});
  const nextView = () => setIndex(i => (i+1)%frames.length);
  const reducedMotion = useReducedMotion() ?? false;
  const frame = frames[index] ?? frames[0];
  if (!frame) return null;
  return <motion.section initial={reducedMotion ? false : {opacity:0,scale:0.97}} animate={{opacity:1,scale:1}} transition={{duration:reducedMotion?0:0.35,ease:[0.22,1,0.36,1]}} className="overflow-hidden rounded-xl border border-neutral-300 bg-neutral-50 shadow-sm" aria-label={`Option ${option.id} visual illustration`}>
    <div className="flex items-center justify-between gap-2 border-b border-neutral-200 bg-white px-3 py-2"><span className={tiny}>Illustrative preview · Option {option.id}</span><span className="font-mono text-[10px] text-neutral-500">{index+1}/{frames.length}</span></div>
    <div className="p-3">
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Explore example views">{frames.map((item,i)=><button type="button" key={item.label} aria-pressed={i===index} onClick={()=>setIndex(i)} className={`${button} ${i===index?'ring-1 ring-neutral-800':''}`}>{item.label}</button>)}</div>
      <AnimatePresence initial={false} mode="wait"><motion.div key={frame.label} initial={{opacity:0,y:reducedMotion?0:7}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:reducedMotion?0:0.2}}><h4 className="mb-3 text-lg font-semibold tracking-tight text-neutral-900">{frame.heading}</h4><Graphic frame={frame} topic={topic} option={option} editor={editor} setEditor={setEditor} onNavigate={nextView}/></motion.div></AnimatePresence>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><span className="text-[10px] text-neutral-600">{isWebsiteBudgetOption(topic, option) ? 'Illustrative design only; colours, page count and price are not agreed.' : 'Neutral example, not a final design.'}</span><button type="button" className={`${button} inline-flex items-center gap-1`} onClick={nextView}>Next view <ArrowRight className="size-3" aria-hidden="true"/></button></div>
    </div>
  </motion.section>;
}
