'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AnimatePresence as MotionAnimatePresence } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Maximize2,
  Redo2,
  Save,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import { useRheaStore } from '@/lib/store';
import { aiRequestHash } from '@/lib/ai/requestHash';
import type { AiCommonRequirement } from '@/lib/studio/aiPlan';
import { fetchAiPlan, getCachedAiPlan } from '@/lib/studio/aiPlanClient';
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
import type { LayoutPlan } from '@/lib/studio/plan';
import { useDesignStore } from '@/lib/studio/store';
import {
  readTourDismissed,
  readTourMemory,
  writeTourDismissed,
  writeTourMemory,
} from '@/lib/studio/tourSteps';
import { CoachLine } from './CoachLine';
import type { DeviceMode } from './DeviceFrame';
import { autoFillPhotos, PhotoPickerModal } from './PhotoPickerModal';
import { StepCheckSave } from './StepCheckSave';
import { StepLook } from './StepLook';
import { StepPages } from './StepPages';
import { StepPlan, type StepPlanAiState } from './StepPlan';
import { KineticActionButton } from './KineticAction';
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
  const lastActionSeq = useDesignStore((s) => s.lastActionSeq);

  const ensureSeeded = useDesignStore((s) => s.ensureSeeded);
  const applyAiPlan = useDesignStore((s) => s.applyAiPlan);
  const applyNewSuggestions = useDesignStore((s) => s.applyNewSuggestions);
  const resetToAnswers = useDesignStore((s) => s.resetToAnswers);
  const removeBlock = useDesignStore((s) => s.removeBlock);
  const setStep = useDesignStore((s) => s.setStep);
  const setCoachMessage = useDesignStore((s) => s.setCoachMessage);
  const setAdvancedOpen = useDesignStore((s) => s.setAdvancedOpen);
  const setTourOpen = useDesignStore((s) => s.setTourOpen);
  const fullscreen = useDesignStore((s) => s.ui.fullscreen);
  const setFullscreen = useDesignStore((s) => s.setFullscreen);
  const setPhotoPickerSlotId = useDesignStore((s) => s.setPhotoPickerSlotId);
  const undo = useDesignStore((s) => s.undo);
  const redo = useDesignStore((s) => s.redo);
  const saveDesign = useDesignStore((s) => s.saveDesign);

  type ActiveToast =
    | { id: number; kind: 'delete'; message: string; contextKey: string; actionSeq: number }
    | { id: number; kind: 'saved'; message: string; contextKey: string; actionSeq: number }
    | { id: number; kind: 'ai_ready'; message: string; contextKey: string; actionSeq: number }
    | { id: number; kind: 'info'; message: string; contextKey: string; actionSeq: number };

  const [device, setDevice] = useState<DeviceMode>('desktop');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [activeToast, setActiveToast] = useState<ActiveToast | null>(null);
  const [toastPaused, setToastPaused] = useState(false);
  const deletingBlockIds = useRef(new Set<string>());
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [photosEnabled, setPhotosEnabled] = useState(false);
  const [rheaHydrated, setRheaHydrated] = useState(() =>
    typeof window === 'undefined' || process.env.NODE_ENV === 'test'
      ? true
      : (useRheaStore.persist?.hasHydrated?.() ?? true),
  );
  const [tourLevelOverride, setTourLevelOverride] =
    useState<StudioKnowledgeLevel | null>(null);
  const [tourJumpStepId, setTourJumpStepId] = useState<string | null>(null);
  const [tourDismissed, setTourDismissed] = useState(() =>
    readTourDismissed(),
  );
  const [aiPlanStatus, setAiPlanStatus] =
    useState<StepPlanAiState['status']>('idle');
  const [aiPlanNote, setAiPlanNote] = useState<string | undefined>(undefined);
  const [aiCommonReqs, setAiCommonReqs] = useState<AiCommonRequirement[]>([]);
  const [aiRegenCount, setAiRegenCount] = useState(0);
  const [pendingAiPlan, setPendingAiPlan] = useState<LayoutPlan | null>(null);
  const lastPhotoCatRef = useRef<string | null>(null);

  const openTourManually = (
    levelOverride: StudioKnowledgeLevel | null,
    jumpStepId: string | null = null,
  ) => {
    writeTourDismissed(false);
    setTourDismissed(false);
    setTourLevelOverride(levelOverride);
    setTourJumpStepId(jumpStepId);
    if (!jumpStepId) {
      writeTourMemory({
        level: levelOverride ?? getStudioLevel(),
        lastStep: 0,
        done: false,
      });
    }
    setTourOpen(true);
  };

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
    !dialogOpen &&
    activeToast &&
    activeToast.contextKey === toastContextKey &&
    lastActionSeq === activeToast.actionSeq
      ? activeToast
      : null;

  useEffect(() => {
    if (!visibleToast || toastPaused) return;
    const ms = visibleToast.kind === 'delete' ? 3000 : 6000;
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
    if (rheaHydrated) return;
    if (useRheaStore.persist?.hasHydrated?.()) {
      const id = window.setTimeout(() => setRheaHydrated(true), 0);
      return () => window.clearTimeout(id);
    }
    const unsub = useRheaStore.persist?.onFinishHydration?.(() => {
      setRheaHydrated(true);
    });
    const fallbackTimer = window.setTimeout(() => {
      setRheaHydrated(true);
    }, 120);
    return () => {
      unsub?.();
      window.clearTimeout(fallbackTimer);
    };
  }, [rheaHydrated]);

  useEffect(() => {
    if (!rheaHydrated) return;
    ensureSeeded(sampleParam ? null : analysis, answers, {
      siteName: user?.business,
      requestText: requestText.trim() ? requestText : undefined,
    });
  }, [rheaHydrated, ensureSeeded, sampleParam, analysis, answers, user?.business, requestText]);

  useEffect(() => {
    if (process.env.NODE_ENV === 'test' || !photosEnabled || !doc) {
      return;
    }
    const photoCategory =
      (doc.plan as { plan?: { photoCategory?: string | null } } | null | undefined)
        ?.plan?.photoCategory ?? null;
    if (!photoCategory) {
      lastPhotoCatRef.current = null;
      return;
    }
    const catChanged =
      lastPhotoCatRef.current !== null && lastPhotoCatRef.current !== photoCategory;
    if (catChanged || (doc.photos?.length ?? 0) === 0) {
      lastPhotoCatRef.current = photoCategory;
      if (catChanged && (doc.photos?.length ?? 0) > 0) {
        useDesignStore.getState().setSlotPhotos([]);
      }
      void autoFillPhotos(photoCategory);
    } else if (lastPhotoCatRef.current === null) {
      lastPhotoCatRef.current = photoCategory;
    }
  }, [photosEnabled, doc]);

  useEffect(() => {
    if (
      process.env.NODE_ENV === 'test' ||
      !aiEnabled ||
      aiConsent !== 'accepted' ||
      sampleParam ||
      !requestText.trim() ||
      !doc?.plan
    ) {
      return;
    }
    const hash = aiRequestHash(
      requestText,
      analysis?.projectType ?? 'website',
    );
    const cached = getCachedAiPlan(hash);
    if (cached) {
      if (cached.status === 'ok' && cached.plan) {
        queueMicrotask(() => {
          setAiPlanStatus('ok');
          setAiPlanNote(cached.note);
          setAiCommonReqs(cached.commonRequirements);
          applyAiPlan(cached.plan!, analysis, answers, {
            siteName: user?.business,
            requestText,
          });
        });
      }
      return;
    }

    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setAiPlanStatus('loading');
    });
    void fetchAiPlan(analysis, answers, requestText, hash).then((result) => {
      if (cancelled) return;
      setAiPlanNote(result.note);
      setAiCommonReqs(result.commonRequirements);
      if (result.status === 'ok' && result.plan) {
        setAiPlanStatus('ok');
        const currentUiStep = useDesignStore.getState().ui.step;
        if (currentUiStep === 0) {
          applyAiPlan(result.plan, analysis, answers, {
            siteName: user?.business,
            requestText,
          });
        } else {
          setPendingAiPlan(result.plan);
          setToastPaused(false);
          setActiveToast({
            id: Date.now(),
            kind: 'ai_ready',
            message: 'Smarter suggestions are ready.',
            contextKey: `${useDesignStore.getState().ui.step}:${useDesignStore.getState().doc?.activePageId ?? ''}`,
            actionSeq: useDesignStore.getState().lastActionSeq,
          });
        }
      } else {
        setAiPlanStatus(result.status);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    aiEnabled,
    aiConsent,
    requestText,
    sampleParam,
    analysis,
    answers,
    user?.business,
    applyAiPlan,
    doc?.plan,
  ]);

  const handleRegenerateAiPlan = useCallback(() => {
    if (
      !aiEnabled ||
      aiConsent !== 'accepted' ||
      !requestText.trim() ||
      aiRegenCount >= 3
    ) {
      return;
    }
    setAiRegenCount((c) => c + 1);
    setAiPlanStatus('loading');
    const hash = aiRequestHash(
      requestText,
      analysis?.projectType ?? 'website',
    );
    void fetchAiPlan(analysis, answers, requestText, hash, {
      bypassCache: true,
    }).then((result) => {
      setAiPlanNote(result.note);
      setAiCommonReqs(result.commonRequirements);
      if (result.status === 'ok' && result.plan) {
        setAiPlanStatus('ok');
        applyAiPlan(result.plan, analysis, answers, {
          siteName: user?.business,
          requestText,
        });
      } else {
        setAiPlanStatus(result.status);
      }
    });
  }, [
    aiEnabled,
    aiConsent,
    requestText,
    aiRegenCount,
    analysis,
    answers,
    user?.business,
    applyAiPlan,
  ]);

  useEffect(() => {
    if (process.env.NODE_ENV === 'test') return;
    if (!rheaHydrated || !doc) return;
    if (tourDismissed) return;
    const level = getStudioLevel();
    if (level === 'expert') return;
    const mem = readTourMemory();
    if (mem?.done) {
      writeTourDismissed(true);
      return;
    }
    setTourOpen(true);
  }, [rheaHydrated, doc, setTourOpen, tourDismissed]);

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

  const showDeleteToast = useCallback(
    (message: string) => {
      setToastPaused(false);
      setActiveToast({
        id: Date.now(),
        kind: 'delete',
        message,
        contextKey: toastContextKey,
        actionSeq: useDesignStore.getState().lastActionSeq,
      });
    },
    [toastContextKey],
  );

  const handleDeleteWithToast = useCallback(
    (pageId: string, blockId: string, friendlyName: string) => {
      if (deletingBlockIds.current.has(blockId)) return;
      deletingBlockIds.current.add(blockId);
      const pageName =
        useDesignStore.getState().doc?.pages.find((p) => p.id === pageId)?.name ??
        'page';
      const targets = Array.from(
        document.querySelectorAll<HTMLElement>('.sc-block-wrap[data-block-id]'),
      ).filter((element) => element.dataset.blockId === blockId);
      const finishDelete = () => {
        const res = removeBlock(pageId, blockId);
        deletingBlockIds.current.delete(blockId);
        if (!res.ok) {
          targets.forEach((element) =>
            element.classList.remove('studio-delete-exit'),
          );
          return;
        }
        showDeleteToast(`${friendlyName} removed from ${pageName}.`);
        setCoachMessage(COACH_MESSAGES.sectionRemoved(friendlyName));
      };

      if ((prefersReduced ?? false) || targets.length === 0) {
        finishDelete();
        return;
      }

      targets.forEach((element) =>
        element.classList.add('studio-delete-exit'),
      );
      window.setTimeout(finishDelete, 240);
    },
    [prefersReduced, removeBlock, setCoachMessage, showDeleteToast],
  );

  const handleSave = useCallback(() => {
    const res = saveDesign();
    if (res.ok) {
      const photosToTrack = useDesignStore.getState().doc?.photos ?? [];
      const seenIds = new Set<string>();
      for (const p of photosToTrack) {
        if (!p.tracked && p.downloadLocation && !seenIds.has(p.id)) {
          seenIds.add(p.id);
          void fetch('/api/studio/photos/track', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              photoId: p.id,
              downloadLocation: p.downloadLocation,
            }),
          })
            .then((r) => {
              if (r.ok) useDesignStore.getState().markPhotoTracked(p.id);
            })
            .catch(() => {});
        }
      }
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
        actionSeq: useDesignStore.getState().lastActionSeq,
      });
      setCoachMessage(COACH_MESSAGES.saved);
    }
  }, [saveDesign, appendBoardLog, setCoachMessage, toastContextKey]);

  useEffect(() => {
    if (!fullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const raf = requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prev;
      requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
      });
    };
  }, [fullscreen]);

  const activePageName =
    doc?.pages.find((p) => p.id === doc.activePageId)?.name ??
    doc?.pages[0]?.name ??
    'Home';
  const canRequestBrowserFs =
    typeof document !== 'undefined' &&
    typeof document.documentElement.requestFullscreen === 'function';

  if (!doc) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center bg-cream text-forestDeep">
        <p className="text-sm font-medium">Preparing your Studio...</p>
      </div>
    );
  }

  return (
    <motion.div
      layout
      transition={{
        duration: prefersReduced ? 0 : 0.32,
        ease: [0.16, 1, 0.3, 1],
      }}
      data-tour="studio-overview"
      data-fullscreen={fullscreen ? 'true' : 'false'}
      className={`${STUDIO_FONT_VARIABLES_CLASS} flex min-h-0 flex-1 flex-col bg-cream text-forestDeep font-sans lg:overflow-hidden ${
        fullscreen ? 'fixed inset-0 z-40' : ''
      }`}
    >
      {fullscreen ? (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-forest/15 bg-cream px-4 py-2 text-xs">
          <div className="flex items-center gap-3">
            <KineticActionButton
              kind="exit"
              label="Exit full screen"
              variant="secondary"
              actionDelayMs={180}
              className="min-h-9! px-3! py-1! text-xs!"
              onClick={() => {
                setFullscreen(false);
                requestAnimationFrame(() => {
                  document
                    .querySelector<HTMLElement>('[data-fullscreen-toggle="true"]')
                    ?.focus();
                });
              }}
            />
            <span className="font-semibold text-forestDeep">
              {activePageName}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              disabled={historyLen === 0}
              aria-label="Undo"
              className="min-h-9! px-2.5! py-1! text-xs!"
              onClick={() => {
                undo();
                setActiveToast(null);
                setCoachMessage(COACH_MESSAGES.undid);
              }}
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Undo</span>
            </Button>
            <Button
              variant="ghost"
              disabled={futureLen === 0}
              aria-label="Redo"
              className="min-h-9! px-2.5! py-1! text-xs!"
              onClick={() => {
                redo();
                setActiveToast(null);
                setCoachMessage(COACH_MESSAGES.redid);
              }}
            >
              <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Redo</span>
            </Button>
            {canRequestBrowserFs ? (
              <Button
                variant="ghost"
                className="min-h-9! px-2.5! py-1! text-xs!"
                onClick={() => {
                  if (document.fullscreenElement) {
                    void document.exitFullscreen?.();
                  } else {
                    void document.documentElement.requestFullscreen?.();
                  }
                }}
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide browser bars</span>
              </Button>
            ) : null}
            <Button
              variant="primary"
              className="min-h-9! px-3! py-1! text-xs!"
              onClick={handleSave}
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save</span>
            </Button>
          </div>
        </header>
      ) : (
        <>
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
              openTourManually(null);
            }}
            onOpenFullTour={() => {
              openTourManually('new');
            }}
            onOpenQuickTour={() => {
              openTourManually('basic');
            }}
            onJumpToTourStep={(id) => {
              openTourManually('new', id);
            }}
            onRequestReset={() => setConfirmResetOpen(true)}
            onOpenAdvanced={() => setAdvancedOpen(true)}
            onOpenDownloads={() => setStep(3)}
            onSaveDesign={handleSave}
          />

          <CoachLine step={step} />
        </>
      )}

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

      <main className="flex min-h-0 flex-1 flex-col lg:overflow-hidden">
        {step === 0 ? (
          <StepPlan
            requestText={requestText}
            analysis={sampleParam ? null : analysis}
            answers={answers}
            siteName={user?.business}
            aiState={
              aiEnabled && aiConsent === 'accepted' && !sampleParam
                ? {
                    status: aiPlanStatus,
                    note: aiPlanNote,
                    commonRequirements: aiCommonReqs,
                    regenerateCount: aiRegenCount,
                    onRegenerate: handleRegenerateAiPlan,
                  }
                : undefined
            }
            onDeleteNotice={showDeleteToast}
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
            onFindFreelancer={() => router.push('/freelancers')}
          />
        ) : null}
      </main>

      <MotionAnimatePresence initial={false}>
        {advancedOpen ? (
          <LazyAdvancedDrawer
            open={advancedOpen}
            onClose={() => setAdvancedOpen(false)}
          />
        ) : null}
      </MotionAnimatePresence>

      {tourOpen ? (
        <LazySpotlightTour
          key={`${tourLevelOverride ?? 'auto'}-${tourJumpStepId ?? 'start'}`}
          open={tourOpen}
          level={tourLevelOverride ?? getStudioLevel()}
          jumpToStepId={tourJumpStepId}
          photosEnabled={photosEnabled}
          device={device}
          onChangeDevice={setDevice}
          onSelectStudioStep={(studioStep, advancedSettingsOpen) => {
            setStep(studioStep);
            setAdvancedOpen(advancedSettingsOpen);
          }}
          onClose={(skipped) => {
            setTourOpen(false);
            setTourJumpStepId(null);
            writeTourDismissed(true);
            setTourDismissed(true);
            if (skipped) {
              setToastPaused(false);
              setActiveToast({
                id: Date.now(),
                kind: 'info',
                message: 'You can reopen the tour from the ? menu.',
                contextKey: toastContextKey,
                actionSeq: useDesignStore.getState().lastActionSeq,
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
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmResetOpen(false);
          }}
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
            onMouseEnter={() => {
              if (visibleToast.kind !== 'delete') setToastPaused(true);
            }}
            onMouseLeave={() => setToastPaused(false)}
            onFocus={() => {
              if (visibleToast.kind !== 'delete') setToastPaused(true);
            }}
            onBlur={() => setToastPaused(false)}
            initial={
              prefersReduced
                ? false
                : { opacity: 0, y: 16, scale: 0.95 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    y: 12,
                    scale: 0.96,
                    transition: {
                      duration: 0.22,
                      ease: [0.4, 0, 1, 1],
                    },
                  }
            }
            transition={{
              duration: prefersReduced ? 0 : 0.26,
              ease: [0.33, 1, 0.68, 1],
            }}
            className={`fixed top-24 right-4 z-40 flex max-w-md flex-wrap items-center gap-3 overflow-hidden rounded-2xl px-4 py-2.5 shadow-2xl ${
              visibleToast.kind === 'delete'
                ? 'border border-[#1A3C2B]/20 bg-[#1A3C2B] text-[#FAF6EC]'
                : 'border border-cream/25 bg-forestDeep text-cream'
            }`}
          >
            {visibleToast.kind === 'delete' ? (
              <Trash2
                className="h-4 w-4 shrink-0 text-[#8FD3A8]"
                aria-hidden="true"
              />
            ) : visibleToast.kind === 'saved' ? (
              <CheckCircle2
                className="h-4 w-4 text-coral shrink-0"
                aria-hidden="true"
              />
            ) : visibleToast.kind === 'ai_ready' && pendingAiPlan ? (
              <Button
                variant="secondary"
                className="min-h-10! px-3! py-1.5! text-xs!"
                onClick={() => {
                  applyAiPlan(pendingAiPlan, analysis, answers, {
                    siteName: user?.business,
                    requestText,
                  });
                  setPendingAiPlan(null);
                  setActiveToast(null);
                }}
              >
                Use them
              </Button>
            ) : null}
            {visibleToast.kind === 'delete' ? (
              <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
                <div
                  key={visibleToast.id}
                  className="studio-delete-toast__progress h-full bg-[#8FD3A8]"
                  style={{
                    animationPlayState: toastPaused ? 'paused' : 'running',
                  }}
                />
              </div>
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
            ) : visibleToast.kind === 'ai_ready' && pendingAiPlan ? (
              <Button
                variant="secondary"
                className="min-h-10! px-3! py-1.5! text-xs!"
                onClick={() => {
                  applyAiPlan(pendingAiPlan, analysis, answers, {
                    siteName: user?.business,
                    requestText,
                  });
                  setPendingAiPlan(null);
                  setActiveToast(null);
                }}
              >
                Use them
              </Button>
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
    </motion.div>
  );
}
