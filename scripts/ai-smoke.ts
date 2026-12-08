import { getTopicsForProject } from '@/lib/engine';
import { generateAiQuestions } from '@/lib/ai/pipeline';
import type { ProjectType } from '@/lib/schemas';

const samples: Array<{ name: string; type: ProjectType; request: string }> = [
  { name: 'bakery', type: 'website', request: 'My bakery makes celebration cakes and fresh bread. Customers need to order cakes online and choose pickup or local delivery. I want a gallery of seasonal designs.' },
  { name: 'gym', type: 'website', request: 'Our neighborhood gym offers strength classes and personal coaching. Members should book a class online, see weekly schedules, and request a free first visit.' },
  { name: 'photographer', type: 'website', request: 'I photograph weddings and family portraits. Couples want to browse full wedding stories, while families need a simple way to choose portrait packages and request a date.' },
  { name: 'law firm', type: 'website', request: 'Our law firm helps small companies with contracts and employment questions. New clients need to describe their issue and request a private consultation with the right team.' },
  { name: 'school', type: 'website', request: 'Our school serves preschool and primary students. Families need to explore programs, learn about the daily routine, and start an admissions inquiry.' },
  { name: 'clinic', type: 'website', request: 'Our clinic offers family medicine and physiotherapy. Patients should find the right service, ask about accessibility, and request an appointment.' },
  { name: 'restaurant', type: 'website', request: 'Our restaurant serves seasonal dinners and weekend brunch. Guests want to browse menus, ask about dietary needs, and reserve a table for a special event.' },
  { name: 'NGO', type: 'website', request: 'Our nonprofit runs after-school tutoring and a neighborhood food program. Volunteers need to learn where help is needed, sign up for a shift, and donate supplies.' },
];

let successful = 0;
for (const sample of samples) {
  const topics = getTopicsForProject(sample.type).map(({ id, topic, question }) => ({ id, topic, question }));
  const result = await generateAiQuestions({ request: sample.request, existingTopics: topics });
  if (result.status === 'ok' && result.questions.length >= 3 && result.questions.length <= 5) successful += 1;
  console.log(`\n${sample.name}: ${result.status} (${result.questions.length} questions; critic ${result.meta.critic})`);
  for (const question of result.questions) console.log(`- ${question.topic}: ${question.question} [basis: “${question.basis.quote}”]`);
  if (result.dropped.length) console.log(`Dropped: ${JSON.stringify(result.dropped)}`);
}
console.log(`\nGrounded question sets: ${successful}/8 (target 6/8).`);
if (successful < 6) process.exitCode = 1;
