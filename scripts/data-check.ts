import website from '../data/website.json';
import { WebsiteChecklistSchema } from '../lib/schemas';
import { registeredPreviewComponents } from '../components/stage/registry';

const registeredComponents = new Set(registeredPreviewComponents);
const parsed = WebsiteChecklistSchema.parse(website);
for (const topic of parsed) {
  if (!topic.whatIsThis.trim()) throw new Error(`Missing whatIsThis for ${topic.id}`);
  for (const option of topic.options) {
    if (!option.typicalHours || option.typicalHours[0] <= 0 || option.typicalHours[0] > option.typicalHours[1]) {
      throw new Error(`Invalid typicalHours for ${topic.id}/${option.id}`);
    }
    if (option.preview && !registeredComponents.has(option.preview.component)) {
      throw new Error(`Unregistered preview component: ${option.preview.component}`);
    }
  }
}
console.log(`Validated ${parsed.length} website topics and their preview data.`);
