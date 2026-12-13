'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import { useDesignStore } from '@/lib/studio/store';
import { DesignTab } from './DesignTab';

interface AdvancedDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function AdvancedDrawer({ open, onClose }: AdvancedDrawerProps) {
  const setCoachMessage = useDesignStore((s) => s.setCoachMessage);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-forestDeep/25"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Advanced settings"
        data-tour="advanced-panel"
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[420px] flex-col border-l border-forest/20 bg-cream text-forestDeep shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-forest/15 p-4">
          <div>
            <h2 className="font-display text-lg font-semibold">
              Advanced settings
            </h2>
            <p className="mt-0.5 text-xs text-forestDeep/75">
              Most people do not need this.
            </p>
          </div>
          <Button
            variant="ghost"
            aria-label="Close Advanced settings"
            className="min-h-11! px-2.5! py-1.5! text-xs!"
            onClick={onClose}
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Close
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <DesignTab onAnnounce={(msg) => setCoachMessage(msg)} />
        </div>
      </div>
    </div>
  );
}
