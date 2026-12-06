import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { registeredPreviewComponents } from '@/components/stage/registry';
import { ChecklistTopicSchema, type ChecklistTopic } from '@/lib/schemas';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const components = new Set(registeredPreviewComponents);
const moneyPattern = /(?:[$€£₹]\s?\d|\b\d[\d,]*(?:\.\d+)?\s?(?:USD|INR|EUR|GBP)\b)/i;
const placeholderPattern = /Example only|Example for Option/i;

for (const project of ['website', 'branding']) {
  const file = path.join(root, 'data', `${project}.json`);
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as unknown;
  const topics = project === 'website'
    ? ChecklistTopicSchema.array().parse(parsed)
    : parsed as ChecklistTopic[];

  for (const topic of topics) {
    if (topic.verified) throw new Error(`${project}/${topic.id} needs human review before demo.`);
    for (const option of topic.options) {
      const location = `${project}/${topic.id}/${option.id}`;
      if (option.hoursVerified !== false) throw new Error(`${location} must remain unverified until human review.`);
      if ([option.title, option.time, option.work, option.cost].some((value) => placeholderPattern.test(value))) {
        throw new Error(`${location} contains a preview placeholder.`);
      }
      if ([option.title, option.time, option.work, option.cost].some((value) => moneyPattern.test(value))) {
        throw new Error(`${location} contains a price without a freelancer rate.`);
      }

      if (topic.kind === 'visual') {
        if (topic.region === 'none' || !option.preview || !components.has(option.preview.component)) {
          throw new Error(`${location} needs a visual preview and a page region.`);
        }
      } else if (topic.kind === 'process') {
        if (!option.process?.adds || !option.process.owner) {
          throw new Error(`${location} needs a process definition.`);
        }
      } else if (!option.effort || !option.time || !option.work || !option.cost) {
        throw new Error(`${location} needs tradeoff data.`);
      }
    }
  }
}

console.log('Checklist previews and definitions are valid.');
