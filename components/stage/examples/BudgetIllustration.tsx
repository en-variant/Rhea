'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { ChecklistOption, ChecklistTopic } from '@/lib/schemas';
import type { IllustrationFrame } from '@/lib/preview/illustrations';
import { BrowserBar } from './PreviewVisuals';

type Page = 'home' | 'menu';
const starterTitle = 'Lean starter build focused on essentials only';
const customTitle = 'Full custom build with tailored design and polish';

export function isWebsiteBudgetOption(topic: ChecklistTopic, option: ChecklistOption) {
  return topic.id === 'budget' && (
    (option.id === 'A' && option.title === starterTitle) ||
    (option.id === 'B' && option.title === customTitle)
  );
}

const images = {
  interior: { file: 'stock-interior.jpg', alt: 'Example café interior' },
  detail: { file: 'stock-detail.jpg', alt: 'Coffee and a croissant on a café table' },
} as const;

const menu = [
  { name: 'Espresso', description: 'A rich, balanced shot of coffee.' },
  { name: 'Cappuccino', description: 'Espresso with steamed milk and foam.' },
  { name: 'Butter croissant', description: 'A flaky, golden pastry.' },
];

const split = { gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))' };
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current';
const action = `px-3 py-2 text-xs font-semibold ${focus}`;

function Photo({ image, className = '', background = false }: { image: keyof typeof images; className?: string; background?: boolean }) {
  return <div className={`${background ? 'absolute inset-0 -z-20' : 'relative'} min-w-0 overflow-hidden ${className}`}>
    <Image src={`/media/asset-preview/${images[image].file}`} alt={images[image].alt}
      fill sizes="(max-width: 640px) 100vw, 600px" unoptimized className="object-cover" />
  </div>;
}

function StarterHome({ openMenu }: { openMenu: () => void }) {
  return <div className="space-y-4 p-3">
    <div className="grid items-center gap-3 rounded-md bg-[#e8eee2] p-3" style={split}>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase text-[#49634b]">Neighbourhood café</p>
        <p className="mt-2 text-xl font-semibold leading-tight text-[#263f32]">Good coffee. Fresh pastries.</p>
        <p className="mt-2 text-xs leading-relaxed text-[#38483b]">A friendly place to enjoy your daily cup.</p>
        <button type="button" onClick={openMenu} className={`mt-3 rounded-md bg-[#315b43] text-white ${action}`}>Explore the menu</button>
      </div>
      <Photo image="interior" className="aspect-[4/3] rounded-md" />
    </div>
    <div className="space-y-1 border-t border-[#ddd8cc] pt-3">
      <p className="text-sm font-semibold text-[#263f32]">Visit us</p>
      <p className="text-xs text-[#4b5149]">Coffee, pastries and a comfortable place to sit.</p>
      <p className="text-xs text-[#4b5149]">Contact the café for opening hours.</p>
    </div>
  </div>;
}

function RefinedHome({ openMenu }: { openMenu: () => void }) {
  return <div className="bg-[#f5efe4]">
    <div className="grid items-center gap-4 p-4" style={split}>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#81542e]">Neighbourhood café</p>
        <p className="mt-2 font-serif text-[clamp(1.5rem,3vw,2.25rem)] font-semibold leading-tight text-[#263f32]">Good coffee.<br/>Fresh pastries.</p>
        <p className="mt-2 text-xs leading-relaxed text-[#38483b]">A friendly place to enjoy your daily cup.</p>
        <button type="button" onClick={openMenu} className={`mt-4 rounded-full bg-[#315b43] text-white ${action}`}>Explore the menu →</button>
      </div>
      <Photo image="interior" className="aspect-[4/3] rounded-tl-[2rem] rounded-br-[2rem] rounded-md shadow-md" />
    </div>
    <div className="grid items-center gap-3 border-t border-[#d5c5af] px-4 py-4" style={split}>
      <Photo image="detail" className="aspect-[16/9] rounded-lg" />
      <div><p className="font-serif text-lg font-semibold">Visit us</p><p className="mt-1 text-xs text-[#4b5149]">Coffee, pastries and a comfortable place to sit.</p><p className="mt-1 text-xs text-[#4b5149]">Contact the café for opening hours.</p></div>
    </div>
  </div>;
}

function CustomHome({ openMenu }: { openMenu: () => void }) {
  return <div className="space-y-0 bg-[#f7f1e5]">
    <div className="relative isolate overflow-hidden bg-[#253b32] text-[#fff7e9]">
      <Photo image="interior" background className="h-full w-full" />
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{background: 'linear-gradient(90deg, rgba(20,43,35,.96), rgba(20,43,35,.74) 65%, rgba(20,43,35,.38))'}} />
      <div className="max-w-[29rem] px-4 py-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#f1c891]">Neighbourhood café</p>
        <p className="mt-3 font-serif text-[clamp(1.65rem,4vw,2.75rem)] font-semibold leading-[1.02] tracking-tight">Good coffee.<br />Fresh pastries.</p>
        <p className="mt-3 max-w-[18rem] text-xs leading-relaxed text-[#f7efe3]">A friendly place to enjoy your daily cup.</p>
        <button type="button" onClick={openMenu} className={`mt-4 rounded-full bg-[#f2d0a4] text-[#233e31] ${action} motion-safe:transition-colors hover:bg-[#fff0d7]`}>Explore the menu <span aria-hidden="true">→</span></button>
      </div>
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-8 -right-8 size-32 rounded-full border border-[#f1c891]/35" />
    </div>
    <div className="grid items-center gap-3 px-4 py-4" style={split}>
      <Photo image="detail" className="aspect-[4/3] rounded-tl-[2rem] rounded-br-[2rem] rounded-tr-md rounded-bl-md" />
      <div className="min-w-0 border-l-2 border-[#a76540] pl-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-[#87502f]">Make yourself at home</p>
        <p className="mt-1 font-serif text-xl font-semibold text-[#263f32]">Visit us</p>
        <p className="mt-1 text-xs leading-relaxed text-[#4c5149]">Coffee, pastries and a comfortable place to sit.</p>
        <p className="mt-2 text-xs text-[#4c5149]">Contact the café for opening hours.</p>
      </div>
    </div>
    <div className="h-1 bg-gradient-to-r from-[#315b43] via-[#b5764f] to-[#e9cba0]" aria-hidden="true" />
  </div>;
}

function MenuPage({ custom, refined = false }: { custom: boolean; refined?: boolean }) {
  return custom ? <div className="bg-[#f7f1e5] text-[#263f32]">
    <div className="relative isolate overflow-hidden bg-[#233e31] px-4 py-6 text-[#fff7e9]">
      <div aria-hidden="true" className="absolute -right-8 -top-12 -z-10 size-44 rounded-full border-[1px] border-[#e9cba0]/40" />
      <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#f1c891]">Coffee &amp; pastries</p>
      <p className="mt-2 font-serif text-3xl font-semibold leading-none">Our menu</p>
      <p className="mt-2 text-xs">Something delicious for every visit.</p>
    </div>
    <div className="grid items-start gap-3 p-4" style={split}>
      <Photo image="detail" className="aspect-[4/5] rounded-t-full rounded-b-lg" />
      <ul className="min-w-0 space-y-0">
        {menu.map((item, index) => <li key={item.name} className="border-b border-[#d5c5af] py-3 first:pt-0 last:border-0">
          <p className="text-[10px] font-semibold tracking-widest text-[#87502f]">0{index + 1}</p>
          <p className="mt-1 font-serif text-lg font-semibold leading-tight">{item.name}</p>
          <p className="mt-1 text-xs leading-relaxed text-[#4c5149]">{item.description}</p>
        </li>)}
      </ul>
    </div>
  </div> : <div className="space-y-3 p-3 text-[#263f32]">
    <p className={refined ? "font-serif text-2xl font-semibold tracking-tight" : "text-xl font-semibold"}>Our menu</p>
    <p className="text-xs text-[#4b5149]">Something delicious for every visit.</p>
    <Photo image="detail" className={refined ? "aspect-[16/7] rounded-tl-[2rem] rounded-br-[2rem] shadow-md" : "aspect-[16/7] rounded-md"} />
    <ul className={refined ? "divide-y divide-[#d5c5af] rounded-xl border border-[#d5c5af] bg-[#f7f1e5] px-4" : "divide-y divide-[#ddd8cc] rounded-md border border-[#ddd8cc] bg-white px-3"}>
      {menu.map(item => <li key={item.name} className="py-2">
        <p className="text-sm font-semibold">{item.name}</p>
        <p className="mt-0.5 text-xs text-[#4b5149]">{item.description}</p>
      </li>)}
    </ul>
  </div>;
}

export function BudgetIllustration({ frame, custom, refined = false }: { frame: IllustrationFrame; custom: boolean; refined?: boolean }) {
  const [page, setPage] = useState<Page>('home');
  const openMenu = () => setPage('menu');
  return <div className="space-y-3">
    <p className="text-xs leading-relaxed text-neutral-600">
      {custom ? 'Custom design example: a photographic hero, editorial typography, tailored layouts and polished details.'
        : refined ? 'Refined design example: coordinated typography, enhanced imagery and more considered spacing.' : 'Starter design example: standard layouts, essential content and simple navigation.'}
    </p>
    <div className="min-w-0 overflow-hidden rounded-lg border border-neutral-300 shadow-sm">
      <BrowserBar />
      <div className={custom ? 'bg-[#f7f1e5] text-[#263f32]' : 'bg-[#fcfaf6] text-[#263f32]'}>
        <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 ${custom ? 'border-[#d5c5af] bg-[#233e31] text-[#fff7e9]' : 'border-[#ddd8cc]'}`}>
          <div className="min-w-0">
            <p className={custom || refined ? 'font-serif text-lg font-semibold leading-none' : 'text-sm font-semibold'}>Example Café</p>
            {custom && <p className="mt-1 text-[9px] uppercase tracking-[0.16em] text-[#f1c891]">Coffee &amp; pastries</p>}
          </div>
          <div role="group" aria-label="Example website pages" className="flex flex-wrap gap-1">
            {(['home', 'menu'] as const).map(item => <button type="button" key={item}
              aria-pressed={page === item} onClick={() => setPage(item)}
              className={`rounded px-2 py-1.5 text-xs font-medium ${focus} ${page === item
                ? custom ? 'bg-[#f2d0a4] text-[#233e31]' : 'bg-[#315b43] text-white'
                : custom ? 'text-[#fff7e9] hover:bg-[#385448]' : 'text-[#263f32] hover:bg-[#e8eee2]'}`}>
              {item === 'home' ? 'Home' : 'Menu'}
            </button>)}
          </div>
        </div>
        <section aria-label={page === 'home' ? 'Example home page' : 'Example menu page'}>
          {page === 'menu' ? <MenuPage custom={custom} refined={refined} /> : custom ? <CustomHome openMenu={openMenu} /> : refined ? <RefinedHome openMenu={openMenu} /> : <StarterHome openMenu={openMenu} />}
        </section>
      </div>
    </div>
    <div className="flex flex-wrap gap-1">
      {frame.items.map(item => <span key={item} className="rounded-md border border-neutral-200 bg-white px-2 py-1 text-xs text-neutral-700">{item}</span>)}
    </div>
    <p className="text-[10px] leading-relaxed text-neutral-600">Same illustrative café content and photos in both options. Navigation is a demonstration, not an agreed page count or colour palette. <a href="/media/asset-preview/CREDITS.md" target="_blank" rel="noreferrer" className="underline">Photo credits</a>.</p>
  </div>;
}
