import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const NEXT_DIR = path.join(ROOT, '.next');
const BUDGET_BYTES = 120 * 1024; // 120 KB gzip

function gzipSize(filePath: string): number {
  const buf = fs.readFileSync(filePath);
  return zlib.gzipSync(buf).length;
}

function readJsonIfExists(filePath: string): Record<string, unknown> | null {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;
}

function main() {
  if (!process.argv.includes('--skip-build')) {
    execSync('npx next build', { stdio: 'inherit', cwd: ROOT });
  }

  const appBuildManifest = readJsonIfExists(
    path.join(NEXT_DIR, 'app-build-manifest.json'),
  ) as { pages?: Record<string, string[]> } | null;

  const pages = appBuildManifest?.pages ?? {};
  const mainChunks = new Set<string>([
    ...(pages['/page'] ?? []),
    ...(pages['/layout'] ?? []),
  ]);
  const studioChunks = new Set<string>(pages['/studio/page'] ?? []);

  const extraStudioChunks = Array.from(studioChunks).filter(
    (c) => !mainChunks.has(c) && c.endsWith('.js'),
  );

  let mainGzip = 0;
  for (const rel of mainChunks) {
    if (!rel.endsWith('.js')) continue;
    const full = path.join(NEXT_DIR, rel);
    if (fs.existsSync(full)) mainGzip += gzipSize(full);
  }

  let studioDeltaGzip = 0;
  for (const rel of extraStudioChunks) {
    const full = path.join(NEXT_DIR, rel);
    if (fs.existsSync(full)) studioDeltaGzip += gzipSize(full);
  }

  console.log(`Main bundle JS (gzip): ${(mainGzip / 1024).toFixed(2)} KB`);
  console.log(`Studio delta JS (gzip): ${(studioDeltaGzip / 1024).toFixed(2)} KB`);
  console.log(`Budget: ${(BUDGET_BYTES / 1024).toFixed(2)} KB`);

  if (studioDeltaGzip > BUDGET_BYTES) {
    console.error(
      `FAIL: Studio route adds ${(studioDeltaGzip / 1024).toFixed(2)} KB gzip (limit 120.00 KB).`,
    );
    process.exit(1);
  }

  console.log('PASS: Studio bundle delta is within 120 KB gzip budget.');
}

main();
