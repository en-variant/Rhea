'use client';

import { Trash2 } from 'lucide-react';

export function DevClearStorageButton() {
  const handleClear = () => {
    try {
      window.localStorage.clear();
      window.sessionStorage.clear();
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  return (
    <button
      type="button"
      onClick={handleClear}
      aria-label="Clear local storage"
      title="Clear localStorage & sessionStorage and reload"
      className="print:hidden fixed bottom-3 right-3 z-30 inline-flex items-center gap-1.5 rounded-full border border-cream/25 bg-forestDeep px-3 py-1.5 text-[11px] font-medium text-cream shadow-md hover:bg-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
    >
      <Trash2 className="h-3 w-3" aria-hidden="true" />
      <span>Clear storage</span>
    </button>
  );
}
