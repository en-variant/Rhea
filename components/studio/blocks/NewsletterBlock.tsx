'use client';

import { memo, useState, type FormEvent } from 'react';
import type { NewsletterBlock as NewsletterBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: NewsletterBlockData;
  context: BlockRenderContext;
}

export const NewsletterBlock = memo(function NewsletterBlock({
  block,
  context,
}: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, buttonLabel, background, spacing } = block.props;
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!context.preview) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStatus('Enter a valid email address.');
      return;
    }
    setStatus('Demo only. Nothing was sent.');
  };

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div className="sc-container" style={{ maxWidth: 640 }}>
        <div className="sc-card">
          {heading ? (
            <h2 className="sc-h3" style={{ marginBottom: 12 }}>
              {heading}
            </h2>
          ) : null}
          <form
            onSubmit={handleSubmit}
            noValidate
            style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}
          >
            <input
              type="email"
              aria-label="Email"
              placeholder="Email"
              value={email}
              onChange={(e) => {
                setStatus(null);
                setEmail(e.target.value);
              }}
              className="sc-input"
              style={{ flex: '1 1 200px' }}
            />
            <button type="submit" className="sc-btn sc-btn-primary">
              {buttonLabel}
            </button>
          </form>
          {context.preview && status ? (
            <p role="status" className="sc-small" style={{ marginTop: 8, fontWeight: 600 }}>
              {status}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
});
