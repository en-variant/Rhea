'use client';

import { memo, useState, type FormEvent } from 'react';
import type { LoginFormBlock as LoginFormBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: LoginFormBlockData;
  context: BlockRenderContext;
}

export const LoginFormBlock = memo(function LoginFormBlock({
  block,
  context,
}: Props) {
  const renderAttr = useRenderCountAttr();
  const {
    heading,
    showRemember,
    showForgot,
    submitLabel,
    altLabel,
    background,
    spacing,
  } = block.props;
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!context.preview) return;
    setSubmitted(true);
  };

  const formCard = (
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
        <div>
          <label
            htmlFor={`${block.id}-email`}
            className="sc-small"
            style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}
          >
            Email
          </label>
          <input
            id={`${block.id}-email`}
            type="email"
            className="sc-input"
          />
        </div>

        <div>
          <label
            htmlFor={`${block.id}-password`}
            className="sc-small"
            style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}
          >
            Password
          </label>
          <input
            id={`${block.id}-password`}
            type="password"
            className="sc-input"
          />
        </div>

        {showRemember || showForgot ? (
          <div
            className="sc-small"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
            }}
          >
            {showRemember ? (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <input type="checkbox" />
                Remember me
              </label>
            ) : (
              <span />
            )}
            {showForgot ? <span className="sc-muted">Forgot password</span> : null}
          </div>
        ) : null}

        <button type="submit" className="sc-btn sc-btn-primary">
          {submitLabel}
        </button>

        {altLabel ? (
          <p className="sc-small sc-muted" style={{ textAlign: 'center', margin: 0 }}>
            {altLabel}
          </p>
        ) : null}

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
            {formCard}
          </div>
        ) : (
          formCard
        )}
      </div>
    </section>
  );
});
