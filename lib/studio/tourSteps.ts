import type { StudioStep } from './copy';
import type { StudioKnowledgeLevel } from './level';

export interface TourStepDef {
  id: string;
  title: string;
  text: string;
  basic: boolean;
  preferredStep: StudioStep;
  requiredStudioState: {
    studioStep: StudioStep;
    advancedSettingsOpen: boolean;
    targetSelector: string;
  };
  hasShowMe?: boolean;
}

type TourStepDefinition = Omit<TourStepDef, 'requiredStudioState'>;

const TOUR_STEP_DEFINITIONS: readonly TourStepDefinition[] = [
  {
    id: 'studio-overview',
    title: 'Your sketch space',
    text: 'Here you can sketch how your site could look. Nothing here is final, and nothing goes live.',
    basic: true,
    preferredStep: 0,
  },
  {
    id: 'plan-card',
    title: 'What we understood',
    text: 'We read your request and prepared a starting point. Each part shows the words of yours that it came from.',
    basic: true,
    preferredStep: 0,
  },
  {
    id: 'plan-sections',
    title: 'Solid or suggested',
    text: 'Sections you asked for are solid. Sections we only guessed carry a Suggested label, and you can remove them in one click.',
    basic: false,
    preferredStep: 0,
  },
  {
    id: 'plan-leftout',
    title: 'What we left out',
    text: 'We never add a shop, blog, sign-in or payments unless you asked. You can add them later.',
    basic: false,
    preferredStep: 0,
  },
  {
    id: 'plan-buttons',
    title: 'Start or start blank',
    text: 'Choose Looks good to use this plan, or start from a blank page.',
    basic: false,
    preferredStep: 0,
  },
  {
    id: 'stepper',
    title: 'Three steps',
    text: 'Look, Pages, then Check and save. You can jump between them any time.',
    basic: false,
    preferredStep: 1,
  },
  {
    id: 'look-cards',
    title: 'Pick a look',
    text: 'A look sets the mood: fonts, shapes and colours. Try a few; you can change your mind.',
    basic: true,
    preferredStep: 1,
    hasShowMe: true,
  },
  {
    id: 'main-colour',
    title: 'Main colour',
    text: 'Pick one colour and the whole page follows it: menu, opening area, buttons and links.',
    basic: true,
    preferredStep: 1,
    hasShowMe: true,
  },
  {
    id: 'suggest-match',
    title: 'Suggest a match',
    text: 'Not sure which backgrounds and accents go with your colour? This button picks the best match and tells you why.',
    basic: false,
    preferredStep: 1,
  },
  {
    id: 'fonts',
    title: 'Fonts',
    text: 'Choose how your headings and text look. Each pair is checked for easy reading.',
    basic: false,
    preferredStep: 1,
  },
  {
    id: 'advanced',
    title: 'Advanced options',
    text: 'For full control: harmony, background style, single colours and the opening-area gradient. You can ignore this.',
    basic: false,
    preferredStep: 1,
  },
  {
    id: 'preview',
    title: 'Live preview',
    text: 'This is your page. Click any part to select it.',
    basic: false,
    preferredStep: 1,
  },
  {
    id: 'device-switch',
    title: 'Phone, tablet, laptop',
    text: 'Most visitors use phones. Check all three sizes.',
    basic: false,
    preferredStep: 1,
  },
  {
    id: 'pages-tab',
    title: 'Pages',
    text: 'A page is one screen of your site, like Home or Contact.',
    basic: false,
    preferredStep: 2,
  },
  {
    id: 'page-list',
    title: 'Add, rename, reorder',
    text: 'Add pages, rename them, or drag to change their order in the menu.',
    basic: false,
    preferredStep: 2,
  },
  {
    id: 'section-selected',
    title: 'Select a section',
    text: 'A section is one block of a page. Click one to edit its words, picture and options.',
    basic: true,
    preferredStep: 2,
  },
  {
    id: 'section-toolbar',
    title: 'Move, copy, remove',
    text: 'Use these buttons to move a section up or down, copy it, or remove it. Removing can be undone.',
    basic: false,
    preferredStep: 2,
  },
  {
    id: 'add-section',
    title: 'Add a section',
    text: 'The plus button opens the catalogue: menus, prices, bookings, shop and payment pages and more.',
    basic: true,
    preferredStep: 2,
  },
  {
    id: 'picker-search',
    title: 'Search the catalogue',
    text: 'Type what you need, such as menu or pay, and the right sections appear.',
    basic: false,
    preferredStep: 2,
  },
  {
    id: 'edit-text',
    title: 'Change the words',
    text: 'Click any text and type. Your own words help your designer the most.',
    basic: false,
    preferredStep: 2,
  },
  {
    id: 'photos',
    title: 'Reference photos',
    text: 'We picked photos that fit your kind of site, only to show the mood. Click a photo to swap it.',
    basic: false,
    preferredStep: 2,
  },
  {
    id: 'undo-redo',
    title: 'Undo and redo',
    text: 'Made a mistake? Undo brings it back. Redo reverses the undo.',
    basic: true,
    preferredStep: 2,
  },
  {
    id: 'check-tab',
    title: 'Easy-to-read check',
    text: 'We check that text is readable on your colours and warn you if not.',
    basic: false,
    preferredStep: 3,
  },
  {
    id: 'save-share',
    title: 'Save and share',
    text: 'Save your design, copy a share link, or download the file for your designer.',
    basic: true,
    preferredStep: 3,
  },
  {
    id: 'help-menu',
    title: 'Help any time',
    text: 'The question mark reopens this tour, changes its level, or jumps to any step.',
    basic: true,
    preferredStep: 3,
  },
];

export const TOUR_STEPS_25: readonly TourStepDef[] =
  TOUR_STEP_DEFINITIONS.map((step) => ({
    ...step,
    requiredStudioState: {
      studioStep: step.preferredStep,
      advancedSettingsOpen: step.id === 'advanced',
      targetSelector:
        step.id === 'advanced'
          ? '[data-tour="advanced-panel"]'
          : `[data-tour="${step.id}"]`,
    },
  }));

export function getTourStepsForLevel(
  level: StudioKnowledgeLevel,
): TourStepDef[] {
  if (level === 'expert') return [];
  if (level === 'basic') return TOUR_STEPS_25.filter((s) => s.basic);
  return [...TOUR_STEPS_25];
}

export const TOUR_MEMORY_KEY = 'rhea-studio-tour-v1';
export const TOUR_DISMISSED_KEY = 'puzzle_board_tour_dismissed';

export interface TourMemory {
  level: StudioKnowledgeLevel;
  lastStep: number;
  done: boolean;
}

export function readTourMemory(): TourMemory | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(TOUR_MEMORY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TourMemory>;
    if (
      (parsed.level === 'new' ||
        parsed.level === 'basic' ||
        parsed.level === 'expert') &&
      typeof parsed.lastStep === 'number' &&
      typeof parsed.done === 'boolean'
    ) {
      return parsed as TourMemory;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeTourMemory(mem: TourMemory): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(TOUR_MEMORY_KEY, JSON.stringify(mem));
  } catch {
    // Ignore quota errors
  }
}

export function readTourDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(TOUR_DISMISSED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function writeTourDismissed(dismissed: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (dismissed) {
      window.localStorage.setItem(TOUR_DISMISSED_KEY, 'true');
    } else {
      window.localStorage.removeItem(TOUR_DISMISSED_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}
