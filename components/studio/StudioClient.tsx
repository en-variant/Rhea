'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Undo2, X } from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import { useRheaStore } from '@/lib/store';
import { COACH_MESSAGES } from '@/lib/studio/copy';
import {
  isStudioTestEnabled,
  STUDIO_SAMPLE_FIXTURES,
  type SampleFixtureId,
} from '@/lib/studio/fixtures';
import { STUDIO_FONT_VARIABLES_CLASS } from '@/lib/studio/fontsLoader';
import {
  getStudioLevel,
  type StudioKnowledgeLevel,
} from '@/lib/studio/level';
import { useDesignStore } from '@/lib/studio/store';
import { readTourMemory } from '@/lib/studio/tourSteps';
import { CoachLine } from './CoachLine';
import type { DeviceMode } from './DeviceFrame';
import { PhotoPickerModal } from './PhotoPickerModal';
import { StepCheckSave } from './StepCheckSave';
import { StepLook } from './StepLook';
import { StepPages } from './StepPages';
import { StepPlan } from './StepPlan';
import { TopBar } from './TopBar';

const LazyAdvancedDrawer = dynamic(
  () => import('./AdvancedDrawer').then((m) => m.AdvancedDrawer),
  { ssr: false },
);

const LazySpotlightTour = dynamic(
  () => import('./tour/SpotlightTour').then((m) => m.SpotlightTour),
  { ssr: false },
);

const LazyDebugPanel = dynamic(
  () => import('./debug/DebugPanel').then((m) => m.DebugPanel),
  { ssr: false },
);

export default function StudioClient() {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const searchParams = useSearchParams();
  const from = searchParams.get('from');
  const testEnabled = isStudioTestEnabled();
  const rawSample = searchParams.get('sample') as SampleFixtureId | null;
  const sampleParam = testEnabled ? rawSample : null;
  const debugParam = testEnabled && searchParams.get('debug') === '1';

  const analysis = useRheaStore((s) => s.analysis);
  const storeAnswers = useRheaStore((s) => s.answers);
  const requestText = useRheaStore((s) => s.text);
  const aiEnabled = useRheaStore((s) => s.aiEnabled);
  const aiConsent = useRheaStore((s) => s.aiConsent);
  const user = useRheaStore((s) => s.user);
  const setCurrentStep = useRheaStore((s) => s.setCurrentStep);
  const openTopic = useRheaStore((s) => s.openTopic);
  const appendBoardLog = useRheaStore((s) => s.appendBoardLog);

  const answers =
    sampleParam && sampleParam in STUDIO_SAMPLE_FIXTURES
      ? STUDIO_SAMPLE_FIXTURES[sampleParam]
      : storeAnswers;

  const doc = useDesignStore((s) => s.doc);
  const step = useDesignStore((s) => s.ui.step);
  const activePageId = useDesignStore((s) => s.doc?.activePageId ?? null);
  const advancedOpen = useDesignStore((s) => s.ui.advancedOpen);
  const tourOpen = useDesignStore((s) => s.ui.tourOpen);
  const photoPickerSlotId = useDesignStore((s) => s.ui.photoPickerSlotId);
  const historyLen = useDesignStore((s) => s.history.length);
  const futureLen = useDesignStore((s) => s.future.length);
  const answersChanged = useDesignStore((s) => s.answersChanged);

  const ensureSeeded = useDesignStore((s) => s.ensureSeeded);
  const applyNewSuggestions = useDesignStore((s) => s.applyNewSuggestions);
  const resetToAnswers = useDesignStore((s) => s.resetToAnswers);
  const removeBlock = useDesignStore((s) => s.removeBlock);
  const setStep = useDesignStore((s) => s.setStep);
  const setCoachMessage = useDesignStore((s) => s.setCoachMessage);
  const setAdvancedOpen = useDesignStore((s) => s.setAdvancedOpen);
  const setTourOpen = useDesignStore((s) => s.setTourOpen);
  const setPhotoPickerSlotId = useDesignStore((s) => s.setPhotoPickerSlotId);
  const undo = useDesignStore((s) => s.undo);
  const redo = useDesignStore((s) => s.redo);
  const saveDesign = useDesignStore((s) => s.saveDesign);

  type ActiveToast =
    | { id: number; kind: 'delete'; message: string; contextKey: string }
    | { id: number; kind: 'saved'; message: string; contextKey: string }
    | { id: number; kind: 'info'; message: string; contextKey: string };

  const [device, setDevice] = useState<DeviceMode>('desktop');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [activeToast, setActiveToast] = useState<ActiveToast | null>(null);
  const [toastPaused, setToastPaused] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [photosEnabled, setPhotosEnabled] = useState(false);
  const [tourLevelOverride, setTourLevelOverride] =
    useState<StudioKnowledgeLevel | null>(null);
  const [tourJumpStepId, setTourJumpStepId] = useState<string | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV === 'test') return;
    let cancelled = false;
    fetch('/api/studio/photos?check=1')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.enabled) setPhotosEnabled(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const toastContextKey = `${activePageId ?? ''}:${step}`;
  const dialogOpen = confirmResetOpen || tourOpen || advancedOpen;
  const visibleToast =
    !dialogOpen && activeToast && activeToast.contextKey === toastContextKey
      ? activeToast
      : null;

  useEffect(() => {
    if (!visibleToast || toastPaused) return;
    const hasAction = visibleToast.kind === 'delete' || visibleToast.kind === 'saved';
    const ms = hasAction ? 8000 : 5000;
    const timer = window.setTimeout(() => setActiveToast(null), ms);
    return () => window.clearTimeout(timer);
  }, [visibleToast, toastPaused]);

  useEffect(() => {
    document.documentElement.dataset.studioOpen = 'true';
    return () => {
      delete document.documentElement.dataset.studioOpen;
    };
  }, []);

  useEffect(() => {
    ensureSeeded(sampleParam ? null : analysis, answers, {
      siteName: user?.business,
      requestText: requestText.trim() ? requestText : undefined,
    });
  }, [ensureSeeded, sampleParam, analysis, answers, user?.business, requestText]);

  useEffect(() => {
    if (!aiEnabled || aiConsent !== 'accepted' || !requestText.trim() || !doc?.plan) {
      return;
    }
    const storedPlan = doc.plan as {
      understanding?: { businessType?: { confidence?: string; source?: string } };
    };
    if (
      storedPlan.understanding?.businessType?.confidence !== 'low' ||
      storedPlan.understanding?.businessType?.source !== 'default'
    ) {
      return;
    }
    let cancelled = false;
    fetch('/api/ai/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'classify', text: requestText }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (
          cancelled ||
          !data ||
          data.status !== 'ok' ||
          !data.classification?.businessType ||
          data.classification.businessType === 'other'
        ) {
          return;
        }
        useDesignStore.getState().replanBusinessType(
          data.classification.businessType,
          sampleParam ? null : analysis,
          answers,
          { siteName: user?.business, requestText },
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [aiEnabled, aiConsent, requestText, doc?.plan, sampleParam, analysis, answers, user?.business]);

  useEffect(() => {
    if (process.env.NODE_ENV === 'test') return;
    const level = getStudioLevel();
    if (level === 'expert') return;
    const mem = readTourMemory();
    if (mem?.done) return;
    setTourOpen(true);
  }, [setTourOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        setActiveToast(null);
        if (e.shiftKey) {
          redo();
          setCoachMessage(COACH_MESSAGES.redid);
        } else {
          undo();
          setCoachMessage(COACH_MESSAGES.undid);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, setCoachMessage]);

  const handleBack = useCallback(() => {
    setCurrentStep(from === 'brief' ? 4 : 3);
    router.push('/workspace');
  }, [from, router, setCurrentStep]);

  const handleOpenQuestion = useCallback(
    (topicId: string) => {
      openTopic(topicId);
      setCurrentStep(3);
      router.push('/workspace');
    },
    [openTopic, router, setCurrentStep],
  );

  const handleDeleteWithToast = useCallback(
    (pageId: string, blockId: string, friendlyName: string) => {
      const res = removeBlock(pageId, blockId);
      if (res.ok) {
        setToastPaused(false);
        setActiveToast({
          id: Date.now(),
          kind: 'delete',
          message: `${friendlyName} removed.`,
          contextKey: toastContextKey,
        });
        setCoachMessage(COACH_MESSAGES.sectionRemoved(friendlyName));
      }
    },
    [removeBlock, setCoachMessage, toastContextKey],
  );

  const handleSave = useCallback(() => {
    const res = saveDesign();
    if (res.ok) {
      appendBoardLog({
        topicId: 'design',
        from: 'empty',
        to: 'confirmed',
        source: 'client',
        at: new Date().toISOString(),
      });
      setToastPaused(false);
      setActiveToast({
        id: Date.now(),
        kind: 'saved',
        message: COACH_MESSAGES.saved,
        contextKey: toastContextKey,
      });
      setCoachMessage(COACH_MESSAGES.saved);
    }
  }, [saveDesign, appendBoardLog, setCoachMessage, toastContextKey]);

  if (!doc) {
    return (
      <div className="flex h-dvh items-center justify-center bg-cream text-forestDeep">
        <p className="text-sm font-medium">Preparing your Studio...</p>
      </div>
    );
  }

  return (
    <div
      data-tour="studio-overview"
      className={`${STUDIO_FONT_VARIABLES_CLASS} flex h-dvh flex-col overflow-hidden bg-cream text-forestDeep font-sans`}
    >
      <TopBar
        from={from}
        step={step}
        device={device}
        canUndo={historyLen > 0}
        canRedo={futureLen > 0}
        onBack={handleBack}
        onSelectStep={setStep}
        onChangeDevice={setDevice}
        onUndo={() => {
          undo();
          setActiveToast(null);
          setCoachMessage(COACH_MESSAGES.undid);
        }}
        onRedo={() => {
          redo();
          setActiveToast(null);
          setCoachMessage(COACH_MESSAGES.redid);
        }}
        onOpenTour={() => {
          setTourLevelOverride(null);
          setTourJumpStepId(null);
          setTourOpen(true);
        }}
        onOpenFullTour={() => {
          setTourLevelOverride('new');
          setTourJumpStepId(null);
          setTourOpen(true);
        }}
        onOpenQuickTour={() => {
          setTourLevelOverride('basic');
          setTourJumpStepId(null);
          setTourOpen(true);
        }}
        onJumpToTourStep={(id) => {
          setTourLevelOverride('new');
          setTourJumpStepId(id);
          setTourOpen(true);
        }}
        onRequestReset={() => setConfirmResetOpen(true)}
        onOpenAdvanced={() => setAdvancedOpen(true)}
        onOpenDownloads={() => setStep(3)}
        onSaveDesign={handleSave}
      />

      <CoachLine step={step} />

      {answersChanged && !bannerDismissed ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-forest/15 bg-creamSoft px-4 py-2 text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-[#B8432F]" aria-hidden="true" />
            <span>Your answers changed since this layout was prepared.</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              className="min-h-9! px-3! py-1! text-xs!"
              onClick={() => {
                applyNewSuggestions(sampleParam ? null : analysis, answers, {
                  siteName: user?.business,
                });
                setBannerDismissed(true);
              }}
            >
              Add new suggestions
            </Button>
            <Button
              variant="ghost"
              className="min-h-9! px-3! py-1! text-xs!"
              onClick={() => setBannerDismissed(true)}
            >
              Keep my layout
            </Button>
          </div>
        </div>
      ) : null}

      <main className="flex min-h-0 flex-1 flex-col">
        {step === 0 ? (
          <StepPlan
            requestText={requestText}
            analysis={sampleParam ? null : analysis}
            answers={answers}
            siteName={user?.business}
          />
        ) : null}
        {step === 1 ? <StepLook device={device} answers={answers} /> : null}
        {step === 2 ? (
          <StepPages
            device={device}
            photosEnabled={photosEnabled}
            onDeleteWithToast={handleDeleteWithToast}
          />
        ) : null}
        {step === 3 ? (
          <StepCheckSave
            device={device}
            answers={answers}
            onOpenQuestion={handleOpenQuestion}
            onSaveDesign={handleSave}
          />
        ) : null}
      </main>

      {advancedOpen ? (
        <LazyAdvancedDrawer
          open={advancedOpen}
          onClose={() => setAdvancedOpen(false)}
        />
      ) : null}

      {tourOpen ? (
        <LazySpotlightTour
          key={`${tourLevelOverride ?? 'auto'}-${tourJumpStepId ?? 'start'}`}
          open={tourOpen}
          level={tourLevelOverride ?? getStudioLevel()}
          jumpToStepId={tourJumpStepId}
          onSelectStudioStep={setStep}
          onClose={(skipped) => {
            setTourOpen(false);
            setTourJumpStepId(null);
            if (skipped) {
              setToastPaused(false);
              setActiveToast({
                id: Date.now(),
                kind: 'info',
                message: 'You can reopen the tour from the ? menu.',
                contextKey: toastContextKey,
              });
            }
          }}
        />
      ) : null}

      {debugParam ? <LazyDebugPanel answers={answers} /> : null}

      {/* Confirm Reset dialog */}
      {confirmResetOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Start over from my answers"
          className="fixed inset-0 z-50 flex items-center justify-center bg-forestDeep/40 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-forest/15 bg-cream p-5 shadow-lg">
            <h2 className="font-display text-lg font-semibold">
              Start over from my answers?
            </h2>
            <p className="mt-2 text-sm text-forestDeep/80">
              This replaces your current layout with a fresh starting layout from your answers. You can undo this.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="secondary"
                className="min-h-10! px-4! py-2! text-xs!"
                onClick={() => setConfirmResetOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                className="min-h-10! px-4! py-2! text-xs!"
                onClick={() => {
                  resetToAnswers(sampleParam ? null : analysis, answers, {
                    siteName: user?.business,
                  });
                  setConfirmResetOpen(false);
                  setCoachMessage(COACH_MESSAGES.reset);
                }}
              >
                Start over
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <PhotoPickerModal
        slotId={photoPickerSlotId}
        category={
          (doc.plan as { plan?: { photoCategory?: string | null } } | null | undefined)
            ?.plan?.photoCategory ?? null
        }
        onClose={() => setPhotoPickerSlotId(null)}
      />

      {/* Single H.1-compliant toast */}
      <AnimatePresence>
        {visibleToast ? (
          <motion.div
            key={visibleToast.id}
            role="status"
            aria-live="polite"
            onMouseEnter={() => setToastPaused(true)}
            onMouseLeave={() => setToastPaused(false)}
            onFocus={() => setToastPaused(true)}
            onBlur={() => setToastPaused(false)}
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={{
              duration: prefersReduced ? 0 : 0.2,
              ease: [0.33, 1, 0.68, 1],
            }}
            className="fixed bottom-20 left-1/2 z-30 -translate-x-1/2 flex flex-wrap items-center gap-3 rounded-2xl border border-forest/40 bg-forestDeep px-4 py-2.5 text-cream shadow-xl"
          >
            {visibleToast.kind === 'saved' ? (
              <CheckCircle2
                className="h-4 w-4 text-coral shrink-0"
                aria-hidden="true"
              />
            ) : null}
            <span className="text-sm font-medium">{visibleToast.message}</span>
            {visibleToast.kind === 'delete' ? (
              <Button
                variant="secondary"
                className="min-h-10! px-3! py-1.5! text-xs!"
                onClick={() => {
                  undo();
                  setActiveToast(null);
                  setCoachMessage(COACH_MESSAGES.undid);
                }}
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                Undo
              </Button>
            ) : visibleToast.kind === 'saved' ? (
              <>
                <Button
                  variant="secondary"
                  className="min-h-10! px-3! py-1.5! text-xs!"
                  onClick={() => {
                    setCurrentStep(3);
                    router.push('/workspace');
                  }}
                >
                  Back to questions
                </Button>
                <Button
                  variant="primary"
                  className="min-h-10! px-3! py-1.5! text-xs! border-cream/30"
                  onClick={() => {
                    setCurrentStep(4);
                    router.push('/workspace');
                  }}
                >
                  View brief
                </Button>
              </>
            ) : null}
            <button
              type="button"
              aria-label="Close notification"
              onClick={() => setActiveToast(null)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-cream/80 hover:bg-white/10 hover:text-cream cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
