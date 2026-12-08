import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const scanRoots = ['app', 'components'];
const allowedBackground = relative(root, join(root, 'components/background'));
const forbidden = [/repeat:\s*Infinity/, /animate-pulse/, /animate-bounce/, /animate-float/];

function filesIn(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? filesIn(path) : /\.(tsx?|jsx?|css)$/.test(path) ? [path] : [];
  });
}

describe('motion static guard', () => {
  it('keeps looping motion out of app content', () => {
    const violations = scanRoots.flatMap((directory) => filesIn(join(root, directory)))
      .filter((path) => !relative(root, path).startsWith(allowedBackground))
      .flatMap((path) => readFileSync(path, 'utf8').split('\n').flatMap((line, index) =>
        forbidden.some((pattern) => pattern.test(line)) ? [`${relative(root, path)}:${index + 1}`] : [],
      ));
    expect(violations).toEqual([]);
  });
});
