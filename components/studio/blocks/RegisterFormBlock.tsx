'use client';

import { memo, useState, type FormEvent } from 'react';
import type { RegisterField, RegisterFormBlock as RegisterFormBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: RegisterFormBlockData;
  context: BlockRenderContext;
}

const FIELD_LABELS: Record<RegisterField, string> = {
  name: 'Name',
  email: 'Email',
  password: 'Password',
  confirmPassword: 'Confirm password',
  phone: 'Phone',
};

export const RegisterFormBlock = memo(function RegisterFormBlock({
  block,
  context,
}: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, fields, showTerms, submitLabel, background, spacing } = block.props;
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!context.preview) return;
    setSubmitted(true);
  };

  const card = (
    <div className="sc-card">
      {heading ? (
        <h2 className="sc-h2" style={{ marginBottom: 16 }}>
          {heading}
        </h2>
      ) : null}
      <form
        onSubmit={handleSubmit}
        noValidate
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'calc(var(--d-unit, 8px) * 2)',
        }}
      >
        {fields.map((field) => (
          <div key={field}>
            <label
              htmlFor={`${block.id}-${field}`}
              className="sc-small"
              style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}
            >
              {FIELD_LABELS[field]}
            </label>
            <input
              id={`${block.id}-${field}`}
              type={
                field === 'email'
                  ? 'email'
                  : field === 'password' || field === 'confirmPassword'
                    ? 'password'
                    : field === 'phone'
                      ? 'tel'
                      : 'text'
              }
              className="sc-input"
            />
          </div>
        ))}

        {showTerms ? (
          <label className="sc-small" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <input type="checkbox" />
            I agree to the terms
          </label>
        ) : null}

        <button type="submit" className="sc-btn sc-btn-primary">
          {submitLabel}
        </button>

        {context.preview && submitted ? (
          <p role="status" className="sc-small" style={{ fontWeight: 600, margin: 0 }}>
            Demo only.
          </p>
        ) : null}
      </form>
    </div>
  );

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div
        className="sc-container"
        style={{ maxWidth: block.variant === 'split' ? undefined : 460 }}
      >
        {block.variant === 'split' ? (
          <div className="sc-grid-2">
            <div
              className="sc-image-box"
              style={{ aspectRatio: '4 / 3' }}
              aria-label="Image"
            >
              Image
            </div>
            {card}
          </div>
        ) : (
          card
        )}
      </div>
    </section>
  );
});
