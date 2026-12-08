import type { ProjectType } from '@/lib/schemas';

export function aiRequestHash(text: string, projectType: ProjectType): string {
  const input = `${projectType}\u0000${text}`;
  let first = 2166136261;
  let second = 5381;
  for (let index = 0; index < input.length; index += 1) {
    const code = input.charCodeAt(index);
    first = Math.imul(first ^ code, 16777619);
    second = Math.imul(second ^ code, 33);
  }
  return `rhea-${(first >>> 0).toString(16)}-${(second >>> 0).toString(16)}`;
}
