'use client';

import { forwardRef, useState, type InputHTMLAttributes } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';

export interface AuthErrorItem {
  fieldId: string;
  message: string;
}

interface AuthErrorSummaryProps {
  errors: AuthErrorItem[];
  title?: string;
}

export const AuthErrorSummary = forwardRef<HTMLDivElement, AuthErrorSummaryProps>(
  function AuthErrorSummary({ errors, title = 'Check these details' }, ref) {
    if (errors.length === 0) return null;
    return (
      <div
        ref={ref}
        tabIndex={-1}
        role="alert"
        aria-labelledby="auth-error-summary-title"
        className="mb-6 rounded-xl border border-[#B8432F]/40 bg-creamSoft p-4 text-forestDeep focus:outline-2 focus:outline-offset-2 focus:outline-[#B8432F]"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-[#B8432F]">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <h2 id="auth-error-summary-title">{title}</h2>
        </div>
        <ul className="mt-2 list-disc space-y-1 pl-6 text-sm">
          {errors.map((item) => (
            <li key={`${item.fieldId}-${item.message}`}>
              <a
                href={`#${item.fieldId}`}
                className="underline underline-offset-2 hover:text-[#B8432F] focus-visible:outline-2 focus-visible:outline-forest"
              >
                {item.message}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  },
);

interface AuthFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  isPassword?: boolean;
}

export function AuthField({
  id,
  label,
  error,
  hint,
  isPassword = false,
  type = 'text',
  className = '',
  ...rest
}: AuthFieldProps) {
  const [visible, setVisible] = useState(false);
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  const inputType = isPassword ? (visible ? 'text' : 'password') : type;

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-forestDeep"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={inputType}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`min-h-12 w-full rounded-xl border bg-cream px-4 py-3 text-base text-forestDeep placeholder:text-forestDeep/50 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest ${
            isPassword ? 'pr-20' : ''
          } ${
            error ? 'border-[#B8432F]' : 'border-forest/25'
          } ${className}`}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            aria-pressed={visible}
            aria-label={visible ? `Hide ${label}` : `Show ${label}`}
            onClick={() => setVisible((prev) => !prev)}
            className="absolute right-2 top-1/2 inline-flex min-h-9 -translate-y-1/2 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-forestDeep hover:bg-forest/5 focus-visible:outline-2 focus-visible:outline-forest cursor-pointer"
          >
            {visible ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{visible ? 'Hide' : 'Show'}</span>
          </button>
        )}
      </div>
      {hint && (
        <p id={hintId} className="text-sm text-forestDeep/75">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          className="flex items-start gap-1.5 text-sm font-medium text-[#B8432F]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
