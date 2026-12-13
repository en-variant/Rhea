'use client';

import { useMemo } from 'react';
import { BriefDocument } from '@/components/brief/BriefDocument';
import type { BriefSnapshotRecord } from '@/lib/snapshots/schema';
import { useRheaStore } from '@/lib/store';
import { useDesignStore } from '@/lib/studio/store';

export default function LocalBriefPrintPage() {
  const analysis = useRheaStore((s) => s.analysis);
  const text = useRheaStore((s) => s.text);
  const projectType = useRheaStore((s) => s.projectType);
  const answers = useRheaStore((s) => s.answers);
  const editedBriefValues = useRheaStore((s) => s.editedBriefValues);
  const designDoc = useDesignStore((s) => s.doc);

  const localSnapshot = useMemo<BriefSnapshotRecord>(() => {
    const items = analysis?.items ?? [];
    const pages = designDoc?.pages ?? [];
    return {
      id: 'local-draft',
      ownerUserId: 'guest',
      briefKey: 'local',
      version: 1,
      hash: 'local-draft-preview',
      title: 'Project Brief (Local Draft)',
      isPublic: false,
      summary: {
        confirmedCount: items.filter((i) => i.label === 'confirmed').length,
        unclearCount: items.filter((i) => i.label === 'unclear').length,
        missingCount: items.filter((i) => i.label === 'missing').length,
        pagesCount: pages.length,
        sectionsCount: pages.reduce((acc, p) => acc + p.blocks.length, 0),
        photosCount: designDoc?.photos?.length ?? 0,
      },
      state: {
        projectType,
        text: analysis?.text || text || 'Project request',
        analysisItems: items.map((i) => ({
          id: i.id,
          topicId: i.topicId,
          label: i.label,
          ...(i.quote ? { quote: i.quote } : {}),
        })),
        answers: answers as unknown as Array<Record<string, unknown>>,
        editedBriefValues,
        design: (designDoc as unknown as Record<string, unknown>) ?? null,
      },
      createdAt: designDoc?.savedAt ?? '1970-01-01T00:00:00.000Z',
    };
  }, [analysis, text, projectType, answers, editedBriefValues, designDoc]);

  return <BriefDocument snapshot={localSnapshot} />;
}
