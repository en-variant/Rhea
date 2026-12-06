'use client';

import { useMemo, useState } from 'react';
import type { PreviewProps } from './types';
import { ExampleShell } from './ExampleShell';

const samplePosts = [
  { id: 1, category: 'Example category 1' },
  { id: 2, category: 'Example category 2' },
  { id: 3, category: 'Example category 3' },
];

export function Blog({ props, compact, forCamera }: PreviewProps) {
  const variant = typeof props.variant === 'string' ? props.variant : 'list';
  const [activePost, setActivePost] = useState<number | null>(null);
  const [category, setCategory] = useState('All examples');
  const [search, setSearch] = useState('');
  const count = typeof props.posts === 'number' ? Math.max(0, Math.min(3, props.posts)) : 3;
  const posts = useMemo(() => samplePosts.slice(0, count).filter((post) => {
    const matchesCategory = category === 'All examples' || post.category === category;
    const matchesSearch = `Example post ${post.id} ${post.category}`.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  }), [category, count, search]);

  if (variant === 'none') return (
    <ExampleShell compact={compact} forCamera={forCamera}>
      <div className="border border-dashed border-neutral-400 bg-white p-5 text-sm text-neutral-800">No blog</div>
    </ExampleShell>
  );

  return (
    <ExampleShell compact={compact} forCamera={forCamera}>
      {activePost !== null ? (
        <article className="space-y-3 border border-neutral-300 bg-white p-4" aria-label={`Example post ${activePost}`}>
          <button type="button" onClick={() => setActivePost(null)} className="border border-neutral-400 px-2 py-1 text-xs text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#1F4D3A]">Back to examples</button>
          <p className="text-sm font-medium text-neutral-900">Example post {activePost}</p>
          <div className="h-4 w-2/3 bg-neutral-200" aria-hidden="true" />
          <div className="h-3 w-full bg-neutral-100" aria-hidden="true" />
          <div className="h-3 w-4/5 bg-neutral-100" aria-hidden="true" />
        </article>
      ) : (
        <div>
          {variant === 'categories' && (
            <div className="mb-3 flex flex-wrap gap-2" aria-label="Example categories">
              {['All examples', ...samplePosts.map((post) => post.category)].map((name) => (
                <button key={name} type="button" aria-pressed={category === name} onClick={() => setCategory(name)} className="border border-neutral-400 bg-white px-2 py-1 text-xs text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#1F4D3A]">{name}</button>
              ))}
            </div>
          )}
          {variant === 'categories' && (
            <label className="mb-3 block text-xs text-neutral-900">Search example posts
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} className="mt-1 block w-full border border-neutral-400 bg-white px-2 py-2 text-sm" />
            </label>
          )}
          <ul className="grid gap-3 @sm/example:grid-cols-3">
            {posts.map((post) => (
              <li key={post.id}>
                <button type="button" onClick={() => setActivePost(post.id)} className="w-full space-y-2 border border-neutral-300 bg-white p-3 text-left focus-visible:outline-2 focus-visible:outline-[#1F4D3A]">
                  <div className="h-20 w-full bg-neutral-200" aria-label="Image placeholder" />
                  <span className="block text-xs text-neutral-700">{post.category}</span>
                  <span className="block text-sm font-medium text-neutral-900">Example post {post.id}</span>
                  <div className="h-3 w-2/3 bg-neutral-100" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          {posts.length === 0 && <p className="mt-3 text-sm text-neutral-700">No example posts match.</p>}
        </div>
      )}
    </ExampleShell>
  );
}
