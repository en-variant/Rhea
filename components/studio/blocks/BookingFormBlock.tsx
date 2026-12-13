'use client';

import { memo, useState } from 'react';
import type { BookingFormBlock as BookingFormBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: BookingFormBlockData;
  context: BlockRenderContext;
}

export const BookingFormBlock = memo(function BookingFormBlock({
  block,
  context,
}: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, submitLabel, background, spacing } = block.props;
  const [submitted, setSubmitted] = useState(false);

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div className="sc-container sc-stack" style={{ maxWidth: 640 }}>
        {heading ? <h2 className="sc-h2">{heading}</h2> : null}
        <form
          className="sc-card sc-stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (context.preview) setSubmitted(true);
          }}
        >
          <div className="sc-grid-2">
            <label className="sc-stack">
              <span className="sc-small" style={{ fontWeight: 600 }}>
                Name
              </span>
              <input type="text" className="sc-input" placeholder="Your name" />
            </label>
            <label className="sc-stack">
              <span className="sc-small" style={{ fontWeight: 600 }}>
                Email
              </span>
              <input type="email" className="sc-input" placeholder="you@example.com" />
            </label>
          </div>
          <div className="sc-grid-2">
            <label className="sc-stack">
              <span className="sc-small" style={{ fontWeight: 600 }}>
                {block.variant === 'tableReservation' ? 'Party size & date' : 'Preferred date'}
              </span>
              <input type="text" className="sc-input" placeholder="Friday, 10:00 AM" />
            </label>
            <label className="sc-stack">
              <span className="sc-small" style={{ fontWeight: 600 }}>
                Notes
              </span>
              <input type="text" className="sc-input" placeholder="Anything to share" />
            </label>
          </div>
          <button type="submit" className="sc-btn sc-btn-primary">
            {submitLabel}
          </button>
          {submitted ? (
            <p className="sc-small" style={{ fontWeight: 600 }}>
              Demo only. No booking was sent.
            </p>
          ) : null}
        </form>
      </div>
    </section>
  );
});
