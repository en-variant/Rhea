// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';

vi.mock('next/font/google', () => {
  const mk = () => () => ({ variable: '--mock-font' });
  return {
    DM_Serif_Display: mk(),
    Inter: mk(),
    Lora: mk(),
    Montserrat: mk(),
    Playfair_Display: mk(),
    Poppins: mk(),
    Source_Sans_3: mk(),
    Space_Grotesk: mk(),
  };
});

import { StepCheckSave } from '@/components/studio/StepCheckSave';
import { VisualDirectionSection } from '@/components/studio/VisualDirectionSection';
import { useDesignStore } from '@/lib/studio/store';
import { analyze } from '@/lib/engine';
import { repairContrastColors } from '@/lib/studio/checks';
import { contrast } from '@/lib/studio/contrast';

describe('Studio Fix for me & Brief reference photos', () => {
  beforeEach(() => {
    useDesignStore.getState().clearAll();
    const analysis = analyze('A bakery website with menu and contact form', 'website');
    useDesignStore.getState().ensureSeeded(analysis, []);
  });

  it('repairs conflicting surface and background contrast in repairContrastColors', () => {
    const fixed = repairContrastColors(
      {
        primary: '#1F4D3A',
        secondary: '#374151',
        accent: '#B8432F',
        background: '#FFFFFF',
        surface: '#111111',
        text: '#888888',
        muted: '#999999',
        border: '#E5E7EB',
      },
      [
        { pair: 'text on background', ratio: 3.5, required: 4.5 },
        { pair: 'text on surface', ratio: 2.1, required: 4.5 },
      ],
    );
    expect(contrast(fixed.text, fixed.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(fixed.text, fixed.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it('fixes contrast issues and shows a visible popup when clicking Fix for me', async () => {
    const doc = useDesignStore.getState().doc!;
    useDesignStore.getState().setTokenGroup('colors', {
      ...doc.tokens.colors,
      text: '#999999',
      background: '#FFFFFF',
    });

    render(
      <StepCheckSave
        device="desktop"
        answers={[]}
        onOpenQuestion={() => {}}
        onSaveDesign={() => {}}
        onFindFreelancer={() => {}}
      />,
    );

    const fixBtn = screen.getByRole('button', { name: 'Fix for me' });
    fireEvent.click(fixBtn);

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Contrast issues fixed')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders reference photos inside VisualDirectionSection when present', () => {
    const doc = useDesignStore.getState().doc!;
    const docWithPhotos = {
      ...doc,
      includeReferencePhotos: true,
      photos: [
        {
          id: 'photo-1',
          slotId: 'hero-1',
          rawUrl: 'https://images.unsplash.com/photo-1',
          alt: 'Warm bakery counter',
          width: 1200,
          height: 800,
          color: '#885533',
          credit: {
            name: 'Jane Baker',
            profileUrl: 'https://unsplash.com/@janebaker',
            photoUrl: 'https://unsplash.com/photos/1',
          },
        },
      ],
    };

    render(<VisualDirectionSection doc={docWithPhotos} answers={[]} />);
    expect(screen.getByText('Reference photos')).toBeInTheDocument();
    expect(screen.getByAltText('Warm bakery counter')).toBeInTheDocument();
    expect(screen.getByText('Photo by Jane Baker')).toBeInTheDocument();
  });
});
