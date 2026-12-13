'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { toPng } from 'html-to-image';
import { ArrowDown, ArrowUp, ArrowUpRight, Check, Copy, Download, Eye, Maximize2, Minimize2, Monitor, MousePointer2, Plus, RotateCcw, Smartphone, Tablet, Trash2 } from 'lucide-react';
import { DeviceFrame, type DeviceType } from '@/components/canvas/DeviceFrame';
import { enhancementBreakdown, enhancementHours, preset, SECTION_IDS, type DesignContext, type SectionId, type StudioProposal, type Visual } from '@/lib/design-proposal';
import { DESIGN_LEVELS, priceRange, type DesignLevel } from '@/lib/freelancer-estimate';
import type { HourlyRate } from '@/lib/auth/types';
import styles from './ProposalEditor.module.css';

type ComponentId = 'nav' | SectionId | 'footer' | 'appearance' | 'motion';
type Variant = { value: string; label: string; description: string };
const library = {
  nav: [
    { value: 'classic', label: 'Classic', description: 'Brand left, links right' },
    { value: 'centered', label: 'Centered', description: 'Symmetrical navigation' },
    { value: 'floating', label: 'Floating', description: 'Elevated capsule' },
  ],
  hero: [
    { value: 'center', label: 'Minimal', description: 'Centered typography' },
    { value: 'split', label: 'Split', description: 'Side-by-side artwork' },
    { value: 'editorial', label: 'Immersive', description: 'Full-bleed composition' },
  ],
  cards: [
    { value: 'list', label: 'List', description: 'Clean horizontal rows' },
    { value: 'grid', label: 'Grid', description: 'Balanced card layout' },
    { value: 'feature', label: 'Featured', description: 'Asymmetrical showcase' },
  ],
  gallery: [
    { value: 'grid', label: 'Uniform', description: 'Equal visual tiles' },
    { value: 'mosaic', label: 'Mosaic', description: 'Varied tile sizes' },
  ],
  contact: [
    { value: 'inline', label: 'Simple', description: 'Compact contact form' },
    { value: 'split', label: 'Split', description: 'Two-column contact' },
  ],
  footer: [
    { value: 'simple', label: 'Minimal', description: 'Compact information' },
    { value: 'columns', label: 'Columns', description: 'Structured link groups' },
  ],
} satisfies Record<Exclude<ComponentId, 'appearance' | 'motion'>, Variant[]>;
const names: Record<ComponentId, string> = {
  nav: 'Navigation', hero: 'Hero', cards: 'Cards', gallery: 'Gallery', contact: 'Contact', footer: 'Footer', appearance: 'Appearance', motion: 'Motion',
};
const themes = {
  forest: { label: 'Botanical', bg: '#f3f4eb', fg: '#18392e', muted: '#506559', accent: '#285743', art: '#a8bba0' },
  sand: { label: 'Warm editorial', bg: '#f5efe5', fg: '#28261e', muted: '#645e50', accent: '#9b4b31', art: '#d8b996' },
  ocean: { label: 'Ocean', bg: '#edf4fa', fg: '#173955', muted: '#496478', accent: '#245a9a', art: '#8fbcd6' },
  ink: { label: 'Noir', bg: '#151b1b', fg: '#f3f3e8', muted: '#abb9b3', accent: '#c6e39d', art: '#394f42' },
};
const deviceIcons = { desktop: Monitor, tablet: Tablet, mobile: Smartphone };
const deviceWidths = { desktop: 1280, tablet: 768, mobile: 390 };
function contrast(hex: string) {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722 > 0.179 ? '#111815' : '#ffffff';
}

function Thumbnail({ component, variant }: { component: Exclude<ComponentId, 'appearance' | 'motion'>; variant: string }) {
  const line = '#71817a', fill = '#a9bfb0', dark = '#29483b';
  return <svg viewBox="0 0 120 72" aria-hidden="true" className={styles.thumbnail}>
    <rect width="120" height="72" rx="4" fill="#e9eee9"/>
    {component === 'nav' ? <>
      <rect x={variant === 'floating' ? 9 : 4} y="11" width={variant === 'floating' ? 102 : 112} height="16" rx={variant === 'floating' ? 8 : 2} fill="#fff"/>
      <rect x={variant === 'centered' ? 50 : 10} y="17" width="19" height="4" rx="2" fill={dark}/>
      {(variant === 'centered' ? [10, 27, 83, 100] : [60, 77, 94]).map(x => <rect key={x} x={x} y="18" width="12" height="2.5" rx="1" fill={line}/>)}
      <rect x="12" y="36" width="55" height="8" rx="2" fill={dark}/><rect x="12" y="49" width="40" height="3" fill={line}/>
      <rect x="79" y="36" width="28" height="24" rx="3" fill={fill}/>
    </> : component === 'hero' ? <>
      {variant === 'editorial' && <rect x="4" y="4" width="112" height="64" rx="3" fill={dark}/>}
      {variant !== 'center' && <><rect x="72" y="10" width="38" height="52" rx="3" fill={fill}/><circle cx="91" cy="36" r="12" stroke={dark} fill="none"/><path d="M78 49 L104 23" stroke={dark}/></>}
      <rect x={variant === 'center' ? 26 : 10} y="22" width={variant === 'center' ? 68 : 52} height="8" rx="2" fill={variant === 'editorial' ? '#ebf6da' : dark}/>
      <rect x={variant === 'center' ? 38 : 10} y="35" width={variant === 'center' ? 44 : 40} height="3" fill={variant === 'editorial' ? '#c8d5cb' : line}/>
      <rect x={variant === 'center' ? 45 : 10} y="45" width="30" height="10" rx="4" fill={variant === 'editorial' ? '#c6e39d' : dark}/>
    </> : component === 'cards' || component === 'gallery' ? <>
      {variant === 'list' ? [10, 30, 50].map(y => <g key={y}><rect x="8" y={y} width="26" height="14" rx="2" fill={fill}/><rect x="41" y={y + 3} width="56" height="3" fill={dark}/><rect x="41" y={y + 9} width="40" height="2" fill={line}/></g>)
        : variant === 'feature' || variant === 'mosaic' ? <><rect x="7" y="8" width="61" height="56" rx="3" fill={dark}/><circle cx="37" cy="36" r="17" fill="none" stroke={fill}/><rect x="74" y="8" width="38" height="25" rx="3" fill={fill}/><rect x="74" y="39" width="38" height="25" rx="3" fill="#c7bca5"/></>
          : [8, 44, 80].map(x => <g key={x}><rect x={x} y="13" width="32" height="33" rx="3" fill={fill}/><circle cx={x+16} cy="28" r="8" stroke={dark} fill="none"/><rect x={x} y="51" width="28" height="3" fill={dark}/><rect x={x} y="57" width="20" height="2" fill={line}/></g>)}
    </> : component === 'contact' ? <>
      {variant === 'split' && <><rect x="9" y="16" width="43" height="7" fill={dark}/><rect x="9" y="29" width="30" height="3" fill={line}/></>}
      <rect x={variant === 'split' ? 61 : 20} y="12" width={variant === 'split' ? 49 : 80} height="48" rx="3" fill="#fff"/>
      {[20, 30, 40].map(y => <rect key={y} x={variant === 'split' ? 66 : 27} y={y} width={variant === 'split' ? 39 : 66} height="6" rx="2" fill={fill}/>)}
      <rect x={variant === 'split' ? 66 : 27} y="51" width="22" height="5" rx="2" fill={dark}/>
    </> : <>
      <rect x="4" y="28" width="112" height="38" rx="3" fill={dark}/>
      <rect x="12" y="38" width="25" height="5" fill="#e9eee9"/>
      {(variant === 'columns' ? [54, 77, 97] : [72]).map(x => <g key={x}><rect x={x} y="38" width="13" height="3" fill={fill}/><rect x={x} y="45" width="13" height="2" fill={fill}/><rect x={x} y="51" width="10" height="2" fill={fill}/></g>)}
    </>}
  </svg>;
}

function Artwork({ index = 0 }: { index?: number }) {
  return <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className={styles.artwork} aria-hidden="true">
    <rect width="400" height="300" fill="var(--art)"/>
    {index % 3 === 0 ? <>
      <path d="M80 300V164a120 120 0 0 1 240 0v136" fill="var(--site-accent)" opacity=".78"/>
      <circle cx="200" cy="147" r="86" fill="none" stroke="var(--site-bg)" strokeWidth="2"/>
      <ellipse cx="200" cy="147" rx="111" ry="31" transform="rotate(-40 200 147)" fill="none" stroke="var(--site-bg)" strokeWidth="2"/>
      <ellipse cx="200" cy="147" rx="111" ry="31" transform="rotate(40 200 147)" fill="none" stroke="var(--site-bg)" strokeWidth="2"/>
      <circle cx="200" cy="147" r="7" fill="var(--site-bg)"/>
    </> : index % 3 === 1 ? <>
      <circle cx="200" cy="150" r="110" fill="var(--site-accent)" opacity=".8"/>
      {[0, 1, 2, 3, 4].map(i => <rect key={i} x={118 + i * 17} y={68 + i * 17} width={164 - i * 34} height={164 - i * 34} rx="2" transform="rotate(35 200 150)" stroke="var(--site-bg)" strokeWidth="2" fill="none"/>)}
    </> : <>
      {[0,1,2,3,4].map(i => <path key={i} d={`M${-20+i*62} 300 Q${100+i*55} 110 ${-20+i*62} 0`} fill="none" stroke="var(--site-accent)" opacity=".75" strokeWidth="28"/>)}
      <circle cx="280" cy="86" r="42" fill="var(--site-bg)" opacity=".62"/>
    </>}
  </svg>;
}

// DeviceFrame is scaled; use its rendered screen coordinates and scroll only
// the canvas, never the surrounding dashboard or the fullscreen dialog.
export function scrollCanvasSection(viewport: HTMLDivElement | null, id: ComponentId) {
  const target = viewport?.querySelector<HTMLElement>(`[data-section="${id}"]`);
  if (!viewport || !target) return;
  if (id === 'nav') { viewport.scrollTop = 0; return; }
  const top = viewport.scrollTop + target.getBoundingClientRect().top - viewport.getBoundingClientRect().top - viewport.clientTop;
  viewport.scrollTop = Math.max(0, top - 6);
}

function Website({ value, context, selected, editing, select, device, exportRef, navigate }: {
  value: StudioProposal; context: DesignContext; selected: ComponentId; editing: boolean;
  select: (id: ComponentId) => void; device: DeviceType; exportRef: React.RefObject<HTMLDivElement | null>; navigate: (id: ComponentId) => void;
}) {
  const v = value.visual;
  const theme = themes[value.palette];
  const accent = v.accent ?? theme.accent;
  const [mobileMenu, setMobileMenu] = useState(false);
  const [message, setMessage] = useState('');
  const vars = { '--site-bg': theme.bg, '--site-fg': theme.fg, '--site-muted': theme.muted, '--site-accent': accent, '--accent-text': contrast(accent), '--art': theme.art,
    '--site-radius': value.rounded ? '20px' : '2px', '--site-space': v.spacing === 'compact' ? '36px' : v.spacing === 'airy' ? '100px' : '64px',
    '--site-font': value.serif ? 'Georgia, serif' : 'Arial, Helvetica, sans-serif' } as CSSProperties;
  const scrollTo = (id: ComponentId) => {
    setMobileMenu(false);
    navigate(id);
  };
  const links: { id: SectionId; label: string }[] = v.sections.map(id => ({ id, label: id === 'hero' ? 'Home' : id === 'cards' ? context.pages.find(p => ['Services','Work','Portfolio','Blog','Shop'].includes(p)) ?? 'Explore' : names[id] }));
  const target = v.sections.find(id => id !== 'hero');
  const go = () => target ? scrollTo(target) : setMessage('Sample action — no live destination.');
  const block = (id: Exclude<ComponentId,'appearance'|'motion'>, content: ReactNode) => <div key={id} className={styles.siteBlock} data-section={id}>
    <div inert={editing || undefined}>{content}</div>
    {editing && <button type="button" data-editor-overlay="" aria-label={`Edit ${names[id]} on canvas`} aria-pressed={selected === id} className={styles.selectOverlay} onClick={() => select(id)}><span>{names[id]} · edit</span></button>}
  </div>;
  const cta = (label: string, action: () => void) => <button type="button" tabIndex={editing ? -1 : undefined} onClick={action} className={styles.siteButton}>{label}<ArrowUpRight aria-hidden="true" size={18}/></button>;
  return <DeviceFrame device={device} ref={exportRef}>
    <div style={vars} className={styles.website} data-hero={value.layout} data-surface={v.surface} data-depth={v.depth} data-button={v.button} data-effect={v.effect} data-device-mode={device}>
      {block('nav', <header className={styles.siteNav} data-nav={v.nav}>
        <strong className={styles.brand}><span className={styles.brandMark} aria-hidden="true"/>{value.title || 'Studio North'}</strong>
        {device === 'mobile' ? <button type="button" tabIndex={editing ? -1 : undefined} aria-expanded={mobileMenu} className={styles.menuButton} onClick={() => setMobileMenu(open => !open)}>{mobileMenu ? 'Close' : 'Menu'} <span aria-hidden="true">☰</span></button> : <nav>{links.map(link => <button key={link.id} type="button" tabIndex={editing ? -1 : undefined} onClick={() => scrollTo(link.id)}>{link.label}</button>)}</nav>}
        {device !== 'mobile' && cta('Explore', go)}
        {device === 'mobile' && mobileMenu && <nav className={styles.mobileMenu}>{links.map(link => <button key={link.id} type="button" tabIndex={editing ? -1 : undefined} onClick={() => scrollTo(link.id)}>{link.label}</button>)}</nav>}
      </header>)}
      {v.sections.map((id) => {
        if (id === 'hero') return block(id, <section className={styles.hero} data-layout={value.layout}>
          <div className={styles.heroCopy}><p className={styles.eyebrow}><span/> DESIGN CONCEPT / 01</p>
            <h2>{value.headline || 'Make an impression.'}</h2>
            <p>A thoughtful digital experience, built around what matters. Discover a fresh direction for your website.</p>
            {cta('Discover more', go)}
          </div>
          {value.layout !== 'center' && <div className={styles.heroArt}><Artwork/><span>FORM / FUNCTION</span></div>}
          <div className={styles.heroMeta}><span>EST. DESIGN CONCEPT</span><span>SCROLL TO EXPLORE ↓</span></div>
        </section>);
        if (id === 'cards') return block(id, <section className={styles.siteSection}>
          <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>01 / EXPLORE</p><h3>{context.pages.includes('Services') ? 'Our services' : context.pages.includes('Blog') ? 'Latest articles' : 'Selected highlights'}</h3></div><span>01 — 03</span></div>
          <div className={styles.cards} data-cards={v.cards}>{['Form & function','A considered approach','Made to connect'].map((title, index) => <article key={title} className={styles.siteCard}><div className={styles.cardArt}><Artwork index={index}/></div><div><p className={styles.eyebrow}>0{index+1} / SAMPLE</p><h4>{title}</h4><p>Illustrative content for this design direction.</p></div></article>)}</div>
        </section>);
        if (id === 'gallery') return block(id, <section className={styles.siteSection}><div className={styles.sectionHeading}><div><p className={styles.eyebrow}>02 / VISUALS</p><h3>Gallery</h3></div><span>Sample artwork</span></div>
          <div className={styles.gallery} data-gallery={v.gallery}>{[0,1,2].map(i => <div key={i}><Artwork index={i}/></div>)}</div></section>);
        return block(id, <section className={styles.siteSection}><div className={styles.contact} data-contact={v.contact}>
          <div><p className={styles.eyebrow}>03 / CONNECT</p><h3>Let&apos;s get in touch.</h3><p>Sample contact section. No information is sent.</p></div>
          <form onSubmit={e => { e.preventDefault(); setMessage('Demo only — nothing was submitted.'); }}>
            <label>Name<input placeholder="Your name" tabIndex={editing ? -1 : undefined}/></label>
            <label>Email<input type="email" placeholder="Your email" tabIndex={editing ? -1 : undefined}/></label>
            <label>Message<textarea rows={2} placeholder="Tell us what you have in mind" tabIndex={editing ? -1 : undefined}/></label>
            <button tabIndex={editing ? -1 : undefined} className={styles.siteButton} type="submit">Send enquiry <ArrowUpRight aria-hidden="true" size={18}/></button>
          </form>
        </div></section>);
      })}
      {block('footer', <footer className={styles.siteFooter} data-footer={v.footer}><strong>{value.title || 'Studio North'}</strong>
        <div><p>Design with intention.</p><small>Illustrative website concept · not a live site</small></div>
        {v.footer === 'columns' && <nav>{links.map(link => <button key={link.id} type="button" tabIndex={editing ? -1 : undefined} onClick={() => scrollTo(link.id)}>{link.label}</button>)}</nav>}
      </footer>)}
      {message && !editing && <p className={styles.demoMessage} role="status">{message}</p>}
    </div>
  </DeviceFrame>;
}

export function ProposalEditor({ value, onChange, disabled, level, context, originalLevel, rate, pricing, onTierChange, save }: {
  value: StudioProposal; onChange: (v: StudioProposal) => void; disabled: boolean; level: DesignLevel;
  context: DesignContext; originalLevel: DesignLevel | null; rate: HourlyRate | null;
  pricing?: { design: string; extra: string; project: string };
  onTierChange?: (level: DesignLevel) => void;
  save?: { action: () => Promise<void>; disabled: boolean; dirty: boolean; feedback: string };
}) {
  const [device, setDevice] = useState<DeviceType>('desktop');
  const [selected, setSelected] = useState<ComponentId>('hero');
  const [mode, setMode] = useState<'edit'|'preview'|'reference'>('edit');
  const [notice, setNotice] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [inlineHeight, setInlineHeight] = useState(0);
  const [focusRequest, setFocusRequest] = useState<{ id: ComponentId } | null>(null);
  const studioRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const expandRef = useRef<HTMLButtonElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const reference = preset(originalLevel ?? 0, context);
  const design = mode === 'reference' ? reference : value;
  const active = selected === 'hero' || selected === 'nav' || selected === 'footer' || selected === 'appearance' || selected === 'motion' || value.visual.sections.includes(selected) ? selected : 'hero';
  const editable = !disabled && mode === 'edit';
  const currentSections: ComponentId[] = ['nav', ...value.visual.sections, 'footer', 'appearance', 'motion'];
  const absent = SECTION_IDS.filter(id => !value.visual.sections.includes(id));
  const update = <K extends keyof StudioProposal,>(key: K, next: StudioProposal[K]) => onChange({ ...value, [key]: next });
  const change = <K extends keyof Visual,>(key: K, next: Visual[K]) => onChange({ ...value, ...(key === 'effect' ? { motion: next !== 'none' } : {}), visual: { ...value.visual, [key]: next } });
  const cost = (candidate: StudioProposal, id: ComponentId) => {
    const line = enhancementBreakdown(candidate, level, context).find(row => row.key === (id === 'hero' ? 'layout' : id));
    return !line ? 'Tier included' : rate ? '+ ' + priceRange(line.hours, rate) : '+ ' + line.hours.join('–') + ' h';
  };
  const choose = (id: Exclude<ComponentId, 'appearance' | 'motion'>, variant: string): StudioProposal => {
    if (id === 'hero') return { ...value, layout: variant as StudioProposal['layout'] };
    return { ...value, visual: { ...value.visual, [id]: variant } };
  };
  const requestSection = (id: ComponentId) => {
    if (id !== 'appearance' && id !== 'motion') setFocusRequest({ id });
  };
  useEffect(() => {
    if (!focusRequest) return;
    const frame = requestAnimationFrame(() => scrollCanvasSection(canvasRef.current, focusRequest.id));
    return () => cancelAnimationFrame(frame);
  }, [focusRequest]);
  useEffect(() => {
    if (detailRef.current) detailRef.current.scrollTop = 0;
  }, [active]);
  useEffect(() => {
    if (!expanded) return;
    const studio = studioRef.current;
    if (!studio) return;

    // The normal editor is a regular in-flow element, not an open dialog.
    // The same element becomes a fixed modal workspace only when requested.
    // Inert siblings keep dashboard controls unavailable during fullscreen.
    const inertSiblings: Element[] = [];
    for (let branch: Element | null = studio; branch?.parentElement; branch = branch.parentElement) {
      for (const sibling of branch.parentElement.children) {
        if (sibling === branch || sibling.hasAttribute('inert')) continue;
        sibling.setAttribute('inert', '');
        inertSiblings.push(sibling);
      }
      if (branch.parentElement === document.body) break;
    }
    const body = document.body;
    const root = document.documentElement;
    const previousBodyOverflow = body.style.overflow;
    const previousRootOverflow = root.style.overflow;
    const previousScrollbarGutter = root.style.scrollbarGutter;
    body.style.overflow = 'hidden';
    root.style.overflow = 'hidden';
    root.style.scrollbarGutter = 'auto';
    expandRef.current?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setExpanded(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(studio.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], summary, [tabindex]'
      )).filter(element => element.tabIndex >= 0 && element.getClientRects().length > 0);
      if (!focusable.length) { event.preventDefault(); return; }
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (!studio.contains(document.activeElement) || (event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      inertSiblings.forEach(element => element.removeAttribute('inert'));
      body.style.overflow = previousBodyOverflow;
      root.style.overflow = previousRootOverflow;
      root.style.scrollbarGutter = previousScrollbarGutter;
      expandRef.current?.focus({ preventScroll: true });
    };
  }, [expanded]);

  function toggleExpanded(next: boolean) {
    const studio = studioRef.current;
    if (!studio) return;
    if (next) setInlineHeight(studio.getBoundingClientRect().height);
    setExpanded(next);
    if (next && mode === 'edit') requestSection(active);
  }
  const select = (id: ComponentId, reveal = false) => { setSelected(id); setMode('edit'); if (reveal) requestSection(id); };
  const switchMode = (next: typeof mode) => {
    if (mode === next) return;
    setMode(next);
    requestSection(next === 'edit' ? active : 'nav');
  };
  const setTier = (next: DesignLevel) => {
    if (next === level) return;
    onTierChange?.(next); setSelected('hero'); setMode('edit'); requestSection('hero');
  };
  const add = (id: SectionId) => {
    change('sections', [...value.visual.sections, id]); setSelected(id); requestSection(id);
  };
  const remove = (id: SectionId) => {
    change('sections', value.visual.sections.filter(section => section !== id)); setSelected('hero'); requestSection('hero');
  };
  const move = (id: SectionId, step: number) => {
    const sections = [...value.visual.sections], from = sections.indexOf(id), to = from + step;
    if (to < 0 || to >= sections.length) return;
    [sections[from], sections[to]] = [sections[to], sections[from]];
    change('sections', sections); requestSection(id);
  };
  async function download() {
    if (!ref.current) return;
    try {
      const url = await toPng(ref.current, { pixelRatio: 2, style: { transform: 'none' }, filter: node => !(node instanceof HTMLElement && node.hasAttribute('data-editor-overlay')) });
      const a = document.createElement('a'); a.href = url; a.download = mode === 'reference' ? 'rhea-design-reference.png' : 'rhea-design-proposal.png'; a.click();
      setNotice('Reference image exported.');
    } catch { setNotice('Export failed. Please try again.'); }
  }
  async function copy() {
    const h = enhancementHours(value, level, context);
    const lines = enhancementBreakdown(value, level, context);
    try {
      await navigator.clipboard.writeText(['Rhea — draft design proposal (not approved scope)', 'Tier: ' + ['Essential','Refined','Tailored'][level], 'Sections: ' + value.visual.sections.map(id => names[id]).join(', '), 'Hero: ' + value.layout + ' | Navigation: ' + value.visual.nav + ' | Theme: ' + themes[value.palette].label, 'Section styles: ' + value.visual.sections.filter(id => id !== 'hero').map(id => names[id] + ': ' + value.visual[id as 'cards' | 'gallery' | 'contact']).join(', ') + ' | Footer: ' + value.visual.footer, 'Appearance: ' + [value.serif ? 'Serif' : 'Sans', value.rounded ? 'Rounded' : 'Sharp', value.visual.button + ' buttons', value.visual.surface + ' surface', value.visual.depth + ' shadows', value.visual.spacing + ' spacing', 'accent ' + (value.visual.accent ?? 'theme default'), 'motion ' + value.visual.effect].join(', '), 'Extra effort: ' + h.join('–') + ' h' + (rate ? ' / ' + priceRange(h, rate) : ''), ...lines.map(line => line.label + ': ' + line.hours.join('–') + ' h'), 'Review overlap with the base estimate before quoting. Sample content only.'].join('\n'));
      setNotice('Proposal summary copied.');
    } catch { setNotice('Clipboard unavailable. Use the pricing breakdown below.'); }
  }
  const options = <K extends keyof Visual,>(label: string, key: K, choices: { value: Visual[K]; label: string }[]) =>
    <fieldset className={styles.optionGroup} disabled={!editable}><legend>{label}</legend><div className={styles.chips}>{choices.map(item => <button key={String(item.value)} type="button" aria-pressed={value.visual[key] === item.value} onClick={() => change(key, item.value)}>{item.label}</button>)}</div></fieldset>;
  return <div style={expanded ? { minHeight: inlineHeight } : undefined}><div ref={studioRef} className={styles.studio} data-expanded={expanded} role={expanded ? 'dialog' : 'region'} aria-label="Design workspace" aria-modal={expanded || undefined}>

    <div className={styles.topbar}>
      <div className={styles.titleGroup}><span className={styles.statusDot}/><div><strong>Design workspace</strong><small>Interactive visual concept</small></div></div>
      <div className={styles.modeGroup} role="group" aria-label="Preview mode">
        <button type="button" aria-pressed={mode === 'edit'} onClick={() => switchMode('edit')}><MousePointer2 size={14}/> Edit</button>
        <button type="button" aria-pressed={mode === 'preview'} onClick={() => switchMode('preview')}><Eye size={14}/> Preview</button>
        <button type="button" aria-pressed={mode === 'reference'} onClick={() => switchMode('reference')}>Original{originalLevel === null ? ' reference' : ''}</button>
      </div>
      <div className={styles.tools}>
      <div className={styles.deviceGroup} role="group" aria-label="Design preview device">{(['desktop','tablet','mobile'] as const).map(d => {
        const Icon = deviceIcons[d]; return <button type="button" key={d} title={d} aria-label={d} aria-pressed={device === d} onClick={() => { setDevice(d); if (mode === 'edit') requestSection(active); }}><Icon size={17}/></button>;
      })}</div>
        <button ref={expandRef} type="button" className={styles.expandButton} aria-label={expanded ? 'Exit fullscreen' : 'Open fullscreen workspace'} aria-pressed={expanded} onClick={() => toggleExpanded(!expanded)}>{expanded ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}<span>{expanded ? 'Exit fullscreen' : 'Fullscreen'}</span></button>
      </div>
    </div>
    <div className={styles.liveEstimate} aria-label="Live design estimate">
      <div className={styles.liveTier}><small>Starting tier</small>{expanded && onTierChange ? <select aria-label="Starting design tier" value={level} disabled={disabled} onChange={e => setTier(Number(e.target.value) as DesignLevel)} title="Changing tiers resets visual customizations">{DESIGN_LEVELS.map((name, index) => <option key={name} value={index}>{name}</option>)}</select> : <strong>{DESIGN_LEVELS[level]}</strong>}</div>
      <div className={styles.liveNumbers} aria-live="polite" aria-atomic="true">
        {pricing && <div><small>Design effort · draft</small><strong data-testid="studio-live-design">{pricing.design}</strong></div>}
        <div><small>Additional enhancements</small><strong data-testid="studio-live-extra">{pricing?.extra ?? (rate ? priceRange(enhancementHours(value, level, context), rate) : enhancementHours(value, level, context).join('–') + ' h')}</strong></div>
        {pricing && <div><small>Project scenario · draft</small><strong data-testid="studio-live-project">{pricing.project}</strong></div>}
      </div>
      {expanded && onTierChange && <small className={styles.tierNote}>Changing tier resets visual customizations.</small>}
    </div>
    <div className={styles.workbench}>
      <div className={styles.canvasArea}>
        <div className={styles.canvasLabel}><span>{mode === 'reference' ? originalLevel === null ? 'Starting reference · client tier undecided' : 'Client-tier reference · illustrative' : mode === 'preview' ? 'Preview · try navigation and sample actions' : 'Click a section to edit'}</span><span>{deviceWidths[device]} px</span></div>
        <div ref={canvasRef} className={styles.canvasWrap} data-testid="design-canvas-viewport" style={{ maxWidth: deviceWidths[device], marginInline: "auto" }}>
          <Website key={mode + ':' + design.visual.effect} value={design} context={context} selected={active} editing={editable} select={select} device={device} exportRef={ref} navigate={requestSection}/>
        </div>
        <div className={styles.canvasCaption}><span>Sample content and artwork · not confirmed deliverables</span><button type="button" onClick={() => void download()}><Download size={14}/> Export PNG</button></div>
      </div>
      <aside className={styles.inspector} aria-label="Visual design inspector">
        <div className={styles.inspectorHeader}><div><small>COMPONENTS</small><strong>Build your layout</strong></div><button type="button" title="Reset to current tier" aria-label="Reset design to tier" disabled={!editable} onClick={() => onChange({ ...preset(level, context), title: value.title, headline: value.headline })}><RotateCcw size={16}/></button></div>
        <div className={styles.componentList}>{currentSections.map(id => <button key={id} type="button" aria-pressed={active === id && mode === 'edit'} onClick={() => select(id, true)}><span>{id === 'appearance' ? '◐' : id === 'motion' ? '✦' : '▤'} {names[id]}</span><span>{active === id && mode === 'edit' ? '●' : '›'}</span></button>)}</div>
        {absent.length > 0 && <div className={styles.addList}><small>ADD SECTION · PROPOSAL ONLY</small>{absent.map(id => <button type="button" key={id} aria-label={"Add " + names[id] + " section"} disabled={!editable} onClick={() => add(id)}><Plus size={13}/> {names[id]}</button>)}</div>}
        <div ref={detailRef} className={styles.inspectorDetail}>
          <div className={styles.detailTitle}><div><small>SELECTED COMPONENT</small><h4>{names[active]}</h4></div><span>{mode === 'edit' ? 'Editing' : 'Read only'}</span></div>
          {active !== 'appearance' && active !== 'motion' && <>
            <div className={styles.variants}>{library[active].map(variant => {
              const candidate = choose(active, variant.value);
              const isSelected = active === 'hero' ? design.layout === variant.value : design.visual[active] === variant.value;
              return <button key={variant.value} type="button" aria-label={`${names[active]}: ${variant.label}`} aria-pressed={isSelected} disabled={!editable} onClick={() => onChange(candidate)}><Thumbnail component={active} variant={variant.value}/><span className={styles.variantTitle}>{variant.label}{isSelected && <Check size={13}/>}</span><small>{variant.description}</small>{mode !== 'reference' && <span className={styles.variantCost}>{cost(candidate, active)}</span>}</button>;
            })}</div>
            {SECTION_IDS.includes(active as SectionId) && <div className={styles.sectionActions}>
              <button type="button" title="Move section up" aria-label="Move section up" disabled={!editable || value.visual.sections.indexOf(active as SectionId) === 0} onClick={() => move(active as SectionId, -1)}><ArrowUp size={14}/></button>
              <button type="button" title="Move section down" aria-label="Move section down" disabled={!editable || value.visual.sections.indexOf(active as SectionId) === value.visual.sections.length - 1} onClick={() => move(active as SectionId, 1)}><ArrowDown size={14}/></button>
              {active !== 'hero' && <button type="button" disabled={!editable} onClick={() => remove(active as SectionId)}><Trash2 size={14}/> Remove</button>}
            </div>}
            {active === 'hero' && <details className={styles.textDetails}><summary>Sample text (optional)</summary><label>Brand name<input maxLength={80} value={value.title} disabled={!editable} onChange={e => update('title', e.target.value)}/></label><label>Headline<input maxLength={160} value={value.headline} disabled={!editable} onChange={e => update('headline',e.target.value)}/></label></details>}
          </>}
          {active === 'appearance' && <>
            <fieldset disabled={!editable} className={styles.optionGroup}><legend>Colour direction</legend><div className={styles.swatches}>{(Object.keys(themes) as StudioProposal['palette'][]).map(key => <button key={key} type="button" aria-pressed={value.palette === key} onClick={() => update('palette',key)}><span style={{ background: themes[key].bg }}><i style={{background:themes[key].accent}}/><i style={{background:themes[key].art}}/></span>{themes[key].label}</button>)}</div></fieldset>
            <label className={styles.colorControl}>Custom accent <input aria-label="Custom accent" type="color" disabled={!editable} value={value.visual.accent ?? themes[value.palette].accent} onChange={e => change('accent',e.target.value)}/><button type="button" disabled={!editable || !value.visual.accent} onClick={() => change('accent',null)}>Reset</button></label>
            <fieldset className={styles.optionGroup} disabled={!editable}><legend>Typography</legend><div className={styles.chips}><button type="button" aria-pressed={!value.serif} onClick={() => update('serif', false)}>Aa Sans</button><button type="button" style={{fontFamily:'Georgia, serif'}} aria-pressed={value.serif} onClick={() => update('serif',true)}>Aa Serif</button></div></fieldset>
            <fieldset className={styles.optionGroup} disabled={!editable}><legend>Corner style</legend><div className={styles.chips}><button type="button" aria-pressed={!value.rounded} onClick={() => update('rounded',false)}>Sharp</button><button type="button" aria-pressed={value.rounded} onClick={() => update('rounded',true)}>Rounded</button></div></fieldset>
            {options('Button style','button',[{value:'solid',label:'Solid'},{value:'outline',label:'Outline'},{value:'pill',label:'Pill'}])}
            {options('Surface','surface',[{value:'flat',label:'Flat'},{value:'gradient',label:'Gradient'},{value:'glass',label:'Glass'}])}
            {options('Shadow','depth',[{value:'none',label:'None'},{value:'soft',label:'Soft'},{value:'bold',label:'Bold'}])}
            {options('Spacing','spacing',[{value:'compact',label:'Compact'},{value:'balanced',label:'Balanced'},{value:'airy',label:'Airy'}])}
          </>}
          {active === 'motion' && <>
            <p className={styles.help}>Choose an effect, then switch to Preview to try it. Motion respects reduced-motion preferences.</p>
            {context.noMotion && <p className={styles.help}>The client requested no animations. Any motion here is an unapproved alternative.</p>}
            {options('Interaction effect','effect',[{value:'none',label:'None'},{value:'lift',label:'Hover lift'},{value:'fade',label:'Fade in'},{value:'slide',label:'Slide in'}])}
          </>}
        </div>
      </aside>
    </div>
    <div className={styles.bottomBar}>
      <div className={styles.bottomStatus}><strong>Draft proposal</strong><small>Never changes the original client brief.</small>{expanded && save?.dirty && <small className={styles.dirty}>Unsaved changes</small>}{notice && <small role="status">{notice}</small>}{expanded && save?.feedback && <small role="status">{save.feedback}</small>}</div>
      <div className={styles.tools}><button type="button" onClick={() => void copy()}><Copy size={15}/> Copy summary</button>{expanded && save && <button type="button" className={styles.saveButton} disabled={save.disabled} onClick={() => void save.action()}>{disabled ? 'Saving…' : 'Save proposal'}</button>}</div>
    </div>
  </div></div>;
}

export function SharedDesignCanvas({ value, context }: {value: StudioProposal; context: DesignContext}) {
  const ref = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [device,setDevice] = useState<DeviceType>('desktop');
  const [notice,setNotice] = useState('');
  async function download() {
    if (!ref.current) return;
    try {
      const url = await toPng(ref.current,{pixelRatio:2,style:{transform:'none'}});
      const a=document.createElement('a'); a.href=url; a.download='rhea-design-proposal.png'; a.click();
    } catch {setNotice('Could not export the image. Try again.');}
  }
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center gap-2">
      {(['desktop','tablet','mobile'] as const).map(d=><button key={d} type="button" aria-pressed={device===d} onClick={()=>setDevice(d)} className="rounded-lg border border-forest/25 px-3 py-2 capitalize text-sm">{d}</button>)}
      <button type="button" onClick={()=>void download()} className="rounded-lg border border-forest/25 px-3 py-2 text-sm">Download PNG</button>
    </div>
    {notice && <p role="alert">{notice}</p>}
    <div ref={viewport} className="max-h-[75vh] overflow-auto rounded-xl border border-forest/15 bg-white print:max-h-none print:overflow-visible">
      <Website value={value} context={context} selected="hero" editing={false} select={()=>{}} device={device} exportRef={ref} navigate={id=>scrollCanvasSection(viewport.current,id)}/>
    </div>
    <p className="text-xs text-forestDeep/75">Sample content and artwork only. The proposal does not change the original brief.</p>
  </div>;
}
