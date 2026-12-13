'use client';

import { memo, useState } from 'react';
import type { CheckoutFormBlock as CheckoutFormBlockData } from '@/lib/studio/schema';
import { useRenderCountAttr, type BlockRenderContext } from './types';

interface Props {
  block: CheckoutFormBlockData;
  context: BlockRenderContext;
}

const STEPS = ['Cart', 'Details', 'Payment', 'Done'] as const;

export const CheckoutFormBlock = memo(function CheckoutFormBlock({
  block,
  context,
}: Props) {
  const renderAttr = useRenderCountAttr();
  const { heading, currency, paymentMethods, submitLabel, background, spacing } =
    block.props;
  const [selectedMethod, setSelectedMethod] = useState(
    paymentMethods[0] ?? 'Card',
  );
  const [delivery, setDelivery] = useState<'standard' | 'express'>('standard');

  return (
    <section
      {...renderAttr}
      className="sc-section"
      data-bg={background}
      data-spacing={spacing}
    >
      <div className="sc-container sc-stack">
        <div
          className="sc-small"
          style={{
            display: 'inline-block',
            alignSelf: 'flex-start',
            padding: '4px 10px',
            borderRadius: 'var(--d-radius)',
            border: '1px solid var(--d-border)',
            background: 'var(--d-surface)',
            fontWeight: 600,
          }}
        >
          Demo only. No payment is taken.
        </div>

        {heading ? <h2 className="sc-h2">{heading}</h2> : null}

        <div
          className="sc-small"
          aria-label="Checkout steps"
          style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}
        >
          {STEPS.map((stepName, idx) => (
            <span
              key={stepName}
              style={{
                fontWeight: idx === 2 ? 700 : 500,
                color: idx === 2 ? 'var(--d-primary)' : 'var(--d-text-muted)',
              }}
            >
              {idx + 1}. {stepName}
            </span>
          ))}
        </div>

        <div className="sc-grid-2">
          <div className="sc-card sc-stack">
            <h3 className="sc-h4">Contact & delivery</h3>
            <label className="sc-stack">
              <span className="sc-small">Full name</span>
              <input type="text" className="sc-input" placeholder="Alex Morgan" />
            </label>
            <label className="sc-stack">
              <span className="sc-small">Delivery address</span>
              <input
                type="text"
                className="sc-input"
                placeholder="123 Main Street"
              />
            </label>

            <div className="sc-stack">
              <span className="sc-small" style={{ fontWeight: 600 }}>
                Delivery choice
              </span>
              <div className="sc-grid-2">
                <label className="sc-card sc-small" style={{ cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name={`delivery-${block.id}`}
                    checked={delivery === 'standard'}
                    onChange={() => {
                      if (context.preview) setDelivery('standard');
                    }}
                  />{' '}
                  Standard ({currency}0.00)
                </label>
                <label className="sc-card sc-small" style={{ cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name={`delivery-${block.id}`}
                    checked={delivery === 'express'}
                    onChange={() => {
                      if (context.preview) setDelivery('express');
                    }}
                  />{' '}
                  Express ({currency}8.00)
                </label>
              </div>
            </div>

            <div className="sc-stack">
              <span className="sc-small" style={{ fontWeight: 600 }}>
                Payment method
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {paymentMethods.map((method) => (
                  <button
                    key={method}
                    type="button"
                    aria-pressed={selectedMethod === method}
                    onClick={() => {
                      if (context.preview) setSelectedMethod(method);
                    }}
                    className={
                      selectedMethod === method
                        ? 'sc-btn sc-btn-primary'
                        : 'sc-btn sc-btn-secondary'
                    }
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            <div className="sc-stack" aria-label="Disabled card fields">
              <label className="sc-stack">
                <span className="sc-small">Card number</span>
                <input
                  type="text"
                  className="sc-input"
                  value="•••• •••• •••• 4242"
                  readOnly
                  disabled
                  tabIndex={-1}
                  autoComplete="off"
                />
              </label>
              <label className="sc-stack">
                <span className="sc-small">Name on card</span>
                <input
                  type="text"
                  className="sc-input"
                  value="Demo Cardholder"
                  readOnly
                  disabled
                  tabIndex={-1}
                  autoComplete="off"
                />
              </label>
              <div className="sc-grid-2">
                <label className="sc-stack">
                  <span className="sc-small">Expiry</span>
                  <input
                    type="text"
                    className="sc-input"
                    value="12/30"
                    readOnly
                    disabled
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </label>
                <label className="sc-stack">
                  <span className="sc-small">CVV</span>
                  <input
                    type="text"
                    className="sc-input"
                    value="•••"
                    readOnly
                    disabled
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </label>
              </div>
            </div>
          </div>

          <aside className="sc-card sc-stack">
            <h3 className="sc-h4">Order summary</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="sc-small">Sample item</span>
              <span className="sc-small">{currency}24.00</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="sc-small">Delivery</span>
              <span className="sc-small">
                {delivery === 'express' ? `${currency}8.00` : `${currency}0.00`}
              </span>
            </div>
            <label className="sc-stack">
              <span className="sc-small">Promo code</span>
              <input type="text" className="sc-input" placeholder="PROMO10" />
            </label>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 700,
                borderTop: '1px solid var(--d-border)',
                paddingTop: 10,
              }}
            >
              <span className="sc-body">Total</span>
              <span className="sc-body">
                {currency}
                {delivery === 'express' ? '32.00' : '24.00'}
              </span>
            </div>
            <button type="button" className="sc-btn sc-btn-primary">
              {submitLabel}
            </button>
          </aside>
        </div>
      </div>
    </section>
  );
});
