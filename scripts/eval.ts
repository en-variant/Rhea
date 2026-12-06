import fs from 'node:fs';
import path from 'node:path';
import { analyze } from '../lib/engine/index';
import type { ProjectType } from '../lib/schemas';

interface RequestCase {
  id: string;
  projectType: ProjectType;
  text: string;
  expected: Record<string, 'confirmed' | 'unclear' | 'missing'>;
}

const file = path.resolve(process.cwd(), 'tests/requests.json');
const cases = JSON.parse(fs.readFileSync(file, 'utf8')) as RequestCase[];

let checks = 0;
let disagreements = 0;
let wronglyConfirmed = 0;

for (const testCase of cases) {
  const analysis = analyze(testCase.text, testCase.projectType);
  const labels = new Map(analysis.items.map((item) => [item.topicId, item.label]));

  for (const [topicId, expected] of Object.entries(testCase.expected)) {
    checks += 1;
    const actual = labels.get(topicId);
    if (actual !== expected) disagreements += 1;
    if (expected !== 'confirmed' && actual === 'confirmed') wronglyConfirmed += 1;
  }
}

console.log(`[Rhea eval] ${cases.length} requests | ${checks} checks | ${checks - disagreements}/${checks} matched | wronglyConfirmed=${wronglyConfirmed}`);
if (disagreements > 0) {
  console.error('Evaluation gate failed: expected labels do not match the rules engine.');
  process.exit(1);
}
