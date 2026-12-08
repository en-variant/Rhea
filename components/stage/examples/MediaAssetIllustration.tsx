'use client';

import Image from 'next/image';
import type { IllustrationFrame } from '@/lib/preview/illustrations';
import { BrowserBar } from './PreviewVisuals';

type Asset = {
  file: string;
  alt: string;
  credit: string;
  source: string;
  license: string;
  licenseUrl: string;
  width: number;
  height: number;
};

const assets: Asset[] = [
  {
    "file": "cafe-logo.png",
    "alt": "Café Central logo",
    "credit": "Café Central logo",
    "source": "https://commons.wikimedia.org/wiki/File:Logo_Caf%C3%A9_Central_edit.svg",
    "license": "Public domain (text logo; trademark rights may apply)",
    "licenseUrl": "https://commons.wikimedia.org/wiki/File:Logo_Caf%C3%A9_Central_edit.svg",
    "width": 600,
    "height": 511
  },
  {
    "file": "cafe-exterior.jpg",
    "alt": "Café Central exterior in Vienna",
    "credit": "Clayton Tang",
    "source": "https://commons.wikimedia.org/wiki/File:Cafe_Central_in_Vienna_exterior.JPG",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "width": 1200,
    "height": 800
  },
  {
    "file": "cafe-interior.jpg",
    "alt": "Café Central historic café interior",
    "credit": "Andreas Praefcke",
    "source": "https://commons.wikimedia.org/wiki/File:Wien_Cafe_Central_2004.jpg",
    "license": "CC BY 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/3.0/",
    "width": 1200,
    "height": 911
  },
  {
  "file": "stock-terrace.jpg",
  "alt": "Stock photograph of a café terrace",
  "credit": "Haberdoedas Photography",
  "source": "https://www.pexels.com/photo/charming-outdoor-cafe-with-cozy-seating-and-greenery-32910562/",
  "license": "Pexels License",
  "licenseUrl": "https://www.pexels.com/license/",
  "width": 1200,
  "height": 800
},
  {
  "file": "stock-interior.jpg",
  "alt": "Stock photograph of a modern coffee shop interior",
  "credit": "Alp Yıldızlar",
  "source": "https://www.pexels.com/photo/modern-cafe-interior-14994661/",
  "license": "Pexels License",
  "licenseUrl": "https://www.pexels.com/license/",
  "width": 1200,
  "height": 800
},
  {
    "file": "stock-detail.jpg",
    "alt": "Stock photograph of a croissant and hot drink",
    "credit": "Amar Preciado",
    "source": "https://www.pexels.com/photo/croissant-near-a-hot-drink-13119735/",
    "license": "Pexels License",
    "licenseUrl": "https://www.pexels.com/license/",
    "width": 1200,
    "height": 800
  }
];

const suppliedAssets = assets.slice(0, 3);
const stockAssets = assets.slice(3);

function AssetPhoto({ asset, className }: { asset: Asset; className: string }) {
  return <Image
    src={`/media/asset-preview/${asset.file}`}
    alt={asset.alt}
    width={asset.width}
    height={asset.height}
    unoptimized
    className={className}
  />;
}

function Gallery({ frame, supplied }: { frame: IllustrationFrame; supplied: boolean }) {
  const photos = supplied ? suppliedAssets : stockAssets;
  return <div className="grid grid-cols-2 gap-2">
    {photos.map((asset, index) =>
      <figure key={asset.file} className="min-w-0 overflow-hidden rounded-lg border border-neutral-200 bg-white p-2">
        <AssetPhoto asset={asset} className={`block aspect-[16/10] w-full rounded-md ${supplied && index === 0 ? 'bg-neutral-100 object-contain p-2' : 'object-cover'}`} />
        <figcaption className="mt-2 space-y-0.5">
          <p className="text-xs font-medium text-neutral-800">{frame.items[index]}</p>
          <p className="break-words text-[10px] text-neutral-600">
            {supplied ? ['Existing logo', 'Real storefront', 'Real café interior'][index] : ['Outdoor setting', 'Interior photography', 'Food and drink detail'][index]}
          </p>
        </figcaption>
      </figure>
    )}
  </div>;
}

function PlacedAssets({ frame, supplied }: { frame: IllustrationFrame; supplied: boolean }) {
  const hero = supplied ? suppliedAssets[2] : stockAssets[1];
  return <div className="space-y-2">
    <div className="min-w-0 overflow-hidden rounded-lg border border-neutral-300 bg-white shadow-sm">
      <BrowserBar />
      <header className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-neutral-200 px-3 py-2">
        {supplied
          ? <AssetPhoto asset={suppliedAssets[0]} className="h-10 w-auto max-w-[45%] object-contain" />
          : <span className="text-sm font-semibold tracking-tight text-neutral-800">Example Café</span>}
        <span className="text-[10px] text-neutral-600">Home · Menu · About</span>
      </header>
      <div className="space-y-3 p-3">
        <div className="grid grid-cols-2 items-center gap-3">
          <div className="min-w-0">
            <p className="text-[9px] uppercase tracking-wider text-neutral-500">Illustrative website</p>
            <p className="mt-1 break-words text-base font-semibold leading-tight text-neutral-900">Welcome to the café</p>
            <p className="mt-1 text-xs text-neutral-600">Example of image placement and page content.</p>
          </div>
          <AssetPhoto asset={hero} className="block aspect-[4/3] w-full rounded-md object-cover" />
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-neutral-200 pt-2">
          {(supplied ? [suppliedAssets[1]] : [stockAssets[0], stockAssets[2]]).map(asset =>
            <AssetPhoto key={asset.file} asset={asset} className="block aspect-[16/9] w-full rounded-md object-cover" />
          )}
          {supplied && <div className="flex min-w-0 flex-col justify-center text-xs text-neutral-600">
            <span className="font-semibold text-neutral-800">About the café</span>
            <span className="mt-1">Sample page content</span>
          </div>}
        </div>
      </div>
    </div>
    <div className="flex flex-wrap gap-1">
      {frame.items.map(item => <span key={item} className="rounded border border-neutral-200 bg-white px-2 py-1 text-[10px] text-neutral-700">{item}</span>)}
    </div>
  </div>;
}

export function MediaAssetIllustration({ frame, supplied }: { frame: IllustrationFrame; supplied: boolean }) {
  const photos = supplied ? suppliedAssets : stockAssets;
  return <div className="space-y-3">
    <p className="text-xs leading-relaxed text-neutral-600">
      {supplied
        ? 'Real café reference: Café Central, Vienna. Its existing assets illustrate what a client could supply. Not affiliated with or endorsed by the café.'
        : 'Curated stock photography examples, not photos of your business. A simple text logo is shown only if needed. Final imagery and colours are agreed separately.'}
    </p>
    {frame.graphic === 'gallery' ? <Gallery frame={frame} supplied={supplied} /> : <PlacedAssets frame={frame} supplied={supplied} />}
    <details className="rounded-md border border-neutral-200 bg-white px-2 py-1 text-[10px] text-neutral-600">
      <summary className="cursor-pointer font-medium focus-visible:outline-2 focus-visible:outline-neutral-800">Image sources and credits</summary>
      <ul className="mt-1 space-y-1">
        {photos.map(asset => <li key={asset.file}>
          <a href={asset.source} target="_blank" rel="noreferrer" className="underline">{asset.credit}</a>
          {' · '}
          <a href={asset.licenseUrl} target="_blank" rel="noreferrer" className="underline">{asset.license}</a>
        </li>)}
      </ul>
      <p className="mt-1">Images resized for preview and cropped to fit where applicable.</p>
    </details>
  </div>;
}
