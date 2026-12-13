'use client';

import { memo, useState, type FormEvent } from 'react';
import type { ContactField, ContactFormBlock as ContactFormBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: ContactFormBlockData;
  context: BlockRenderContext;
}

const FIELD_LABELS: Record<ContactField, string> = {
  name: 'Name',
  email: 'Email',
  phone: 'Phone',
  service: 'Service',
  budget: 'Budget range',
  message: 'Message',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ContactFormBlock = memo(function ContactFormBlock({
  block,
  context,
}: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, fields, submitLabel, background, spacing } = block.props;
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!context.preview) return;

    const nextErrors: Record<string, string> = {};
    for (const field of fields) {
      const val = (values[field] ?? '').trim();
      if (!val) {
        nextErrors[field] = `${FIELD_LABELS[field]} is required.`;
      } else if (field === 'email' && !EMAIL_RE.test(val)) {
        nextErrors[field] = 'Enter a valid email address.';
      }
    }

    setErrors(nextErrors);
    setSubmitted(Object.keys(nextErrors).length === 0);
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
            {fields.map((field) => {
              const id = `${block.id}-${field}`;
              const label = FIELD_LABELS[field];
              const value = values[field] ?? '';
              const err = errors[field];

              return (
                <div key={field}>
                  <label
                    htmlFor={id}
                    className="sc-small"
                    style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}
                  >
                    {label}
                  </label>
                  {field === 'message' ? (
                    <textarea
                      id={id}
                      className="sc-textarea"
                      rows={4}
                      value={value}
                      onChange={(e) => {
                        setSubmitted(false);
                        setValues((v) => ({ ...v, [field]: e.target.value }));
                      }}
                    />
                  ) : field === 'service' || field === 'budget' ? (
                    <select
                      id={id}
                      className="sc-select"
                      value={value}
                      onChange={(e) => {
                        setSubmitted(false);
                        setValues((v) => ({ ...v, [field]: e.target.value }));
                      }}
                    >
                      <option value="">Select...</option>
                      <option value="Option 1">Option 1</option>
                      <option value="Option 2">Option 2</option>
                      <option value="Option 3">Option 3</option>
                    </select>
                  ) : (
                    <input
                      id={id}
                      type={field === 'email' ? 'email' : field === 'phone' ? 'tel' : 'text'}
                      className="sc-input"
                      value={value}
                      onChange={(e) => {
                        setSubmitted(false);
                        setValues((v) => ({ ...v, [field]: e.target.value }));
                      }}
                    />
                  )}
                  {err ? (
                    <p
                      role="alert"
                      className="sc-small"
                      style={{ color: 'var(--d-accent)', marginTop: 4 }}
                    >
                      {err}
                    </p>
                  ) : null}
                </div>
              );
            })}

            <div>
              <button type="submit" className="sc-btn sc-btn-primary">
                {submitLabel}
              </button>
            </div>

            {context.preview && submitted ? (
              <p role="status" className="sc-small" style={{ fontWeight: 600 }}>
                Demo only. Nothing was sent.
              </p>
            ) : null}
          </form>
        </div>
      </div>
    </section>
  );
});
