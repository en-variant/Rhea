export type StudioKnowledgeLevel = 'new' | 'basic' | 'expert';

export const STUDIO_LEVEL_KEY = 'rhea-studio-level-v1';

export function getStudioLevel(): StudioKnowledgeLevel {
  if (typeof window === 'undefined' || !window.localStorage) return 'new';
  const raw = window.localStorage.getItem(STUDIO_LEVEL_KEY);
  if (raw === 'new' || raw === 'basic' || raw === 'expert') return raw;
  return 'new';
}

export function setStudioLevel(level: StudioKnowledgeLevel): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STUDIO_LEVEL_KEY, level);
  } catch {
    // Ignore quota errors
  }
}
