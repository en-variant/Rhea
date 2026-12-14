import { RheaIllusionLoader } from '@/components/RheaIllusionLoader';

export default function Loading() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-8">
      <RheaIllusionLoader
        variant="inline"
        label="Loading your page…"
        className="min-h-[18rem] p-6"
      />
    </main>
  );
}
