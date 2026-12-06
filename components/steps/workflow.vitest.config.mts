import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Run Raziq's workflow tests without changing the team's shared Vitest config.
const root = fileURLToPath(new URL('../../', import.meta.url));
export default defineConfig({
  root,
  resolve: { alias: { '@': root } },
  test: { include: ['components/steps/workflow.test.ts'] },
});
