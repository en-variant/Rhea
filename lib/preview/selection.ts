import type { OptionId } from '@/lib/schemas';
import type { OptionStageState } from '@/lib/store';

// An explicit lock always wins over passive hover or focus. Only a separate
// comparison action may display two options.
export function selectedPreviewIds(stage: OptionStageState): OptionId[] {
  const pinned = stage.pinned.filter((id): id is OptionId => id !== null);
  if (stage.mode === 'comparing' && pinned.length === 2) return pinned;
  if (pinned.length) return pinned.slice(0, 1);
  return stage.hoverOptionId ? [stage.hoverOptionId] : [];
}
