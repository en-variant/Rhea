import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

describe('Studio code splitting', () => {
  it('code-splits StudioClient with next/dynamic ssr: false', () => {
    const pageSrc = fs.readFileSync(
      path.join(ROOT, 'app/studio/page.tsx'),
      'utf8',
    );
    const loaderSrc = fs.readFileSync(
      path.join(ROOT, 'app/studio/StudioLoader.tsx'),
      'utf8',
    );

    expect(pageSrc).not.toContain('StudioClient');
    expect(loaderSrc).toContain("import('@/components/studio/StudioClient')");
    expect(loaderSrc).toContain('ssr: false');
  });

  it('keeps Studio code out of main landing and Decide entry imports', () => {
    const homeSrc = fs.readFileSync(path.join(ROOT, 'app/page.tsx'), 'utf8');
    const decideSrc = fs.readFileSync(
      path.join(ROOT, 'components/steps/StepDecide.tsx'),
      'utf8',
    );

    expect(homeSrc).not.toContain('components/studio');
    expect(homeSrc).not.toContain('lib/studio');
    expect(decideSrc).not.toContain('components/studio');
    // Lazy imports are permitted; static imports would pull Studio into the entry bundle.
    expect(decideSrc).not.toMatch(/(?:import|export)\s+[^;]*?\sfrom\s*['"][^'"]*lib\/studio\//);
    expect(decideSrc).not.toContain('Customise through puzzle');
  });

  it('excludes Studio chunks from main bundle manifest when built', () => {
    const manifestPath = path.join(ROOT, '.next/app-build-manifest.json');
    if (!fs.existsSync(manifestPath)) return;

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      pages?: Record<string, string[]>;
    };
    const mainChunks = manifest.pages?.['/page'] ?? [];
    for (const chunk of mainChunks) {
      expect(chunk.toLowerCase()).not.toContain('studio');
    }
  });
});
