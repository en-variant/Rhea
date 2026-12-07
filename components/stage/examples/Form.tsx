'use client';

import { useId, useState, type FormEvent } from 'react';
import type { PreviewProps } from './types';
import { ExampleShell } from './ExampleShell';

const labels: Record<string, string> = {
  name: 'Name', email: 'Email', phone: 'Phone', service: 'Service', budgetRange: 'Budget range', message: 'Message',
};

function validate(field: string, value: string): string {
  if (!value.trim()) return `${labels[field] ?? field} is required.`;
  if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Enter a valid email address.';
  return '';
}

export function Form({ props, compact, forCamera }: PreviewProps) {
  const instanceId = useId();
  const fields = Array.isArray(props.fields) ? props.fields.filter((field): field is string => typeof field === 'string') : [];
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [success, setSuccess] = useState(false);

  function update(field: string, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setSuccess(false);
  }

  function validateAll() {
    const next: Record<string, string> = {};
    for (const field of fields) {
      const message = validate(field, values[field] ?? '');
      if (message) next[field] = message;
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (validateAll()) setSuccess(true);
  }

  return (
    <ExampleShell compact={compact} forCamera={forCamera}>
      <form noValidate onSubmit={submit} className="space-y-3" aria-label={`${String(props.variant ?? 'Example')} contact form example`}>
        {fields.map((field) => {
          const label = labels[field] ?? field;
          const common = {
            id: `${instanceId}-example-${field}`,
            name: field,
            required: true,
            value: values[field] ?? '',
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => update(field, event.target.value),
            onBlur: () => setErrors((current) => ({ ...current, [field]: validate(field, values[field] ?? '') })),
            'aria-invalid': Boolean(errors[field]),
            'aria-describedby': errors[field] ? `${instanceId}-error-${field}` : undefined,
            className: 'block w-full rounded-md border border-neutral-400 bg-white px-2 py-2 text-sm text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#333333]',
          };
          return (
            <div key={field}>
              <label htmlFor={`${instanceId}-example-${field}`} className="mb-1 block text-sm font-medium text-neutral-900">{label} <span aria-hidden="true">*</span><span className="sr-only">(required)</span></label>
              {field === 'message' ? <textarea {...common} rows={3} /> : field === 'service' || field === 'budgetRange' ? (
                <select {...common}>
                  <option value="">Choose an example option</option>
                  <option value="example-one">Example 1</option>
                  <option value="example-two">Example 2</option>
                </select>
              ) : <input {...common} type={field === 'email' ? 'email' : field === 'phone' ? 'tel' : 'text'} />}
              {errors[field] && <p id={`${instanceId}-error-${field}`} className="mt-1 text-sm text-[#262626]">{errors[field]}</p>}
            </div>
          );
        })}
        {fields.includes('service') && <p className="text-xs text-neutral-700">Attachment upload is not active in this demo.</p>}
        <button type="submit" className="rounded-md border border-[#333333] bg-[#333333] px-4 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#333333]">Send</button>
        <p aria-live="polite" role={success ? 'status' : submitted && Object.keys(errors).length ? 'alert' : undefined} className="min-h-5 text-sm text-neutral-900">
          {success ? 'Demo only. Nothing was sent.' : submitted && Object.keys(errors).length ? `${Object.keys(errors).length} fields need attention.` : ''}
        </p>
      </form>
    </ExampleShell>
  );
}
