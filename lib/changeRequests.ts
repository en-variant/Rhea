import type { ChangeRequest } from '@/lib/schemas';
import { getTopicsForProject } from '@/lib/engine';
import type { ProjectType } from '@/lib/schemas';

export function impactForChange(projectType: ProjectType, topicId?: string): string {
  if (!topicId) return 'Impact to be discussed';
  const topic = getTopicsForProject(projectType).find((item) => item.id === topicId);
  if (!topic) return 'Impact to be discussed';

  const option = topic.options.find((item) => item.id === topic.recommended);
  if (!option) return 'Impact to be discussed';
  return `Time: ${option.time}; Work: ${option.work}; Cost: ${option.cost}`;
}

export function requestBecomesAgreed(request: ChangeRequest): ChangeRequest {
  if (request.status === 'declined') return request;
  if (request.clientAgreed && request.freelancerAgreed) {
    return { ...request, status: 'agreed' };
  }
  return { ...request, status: 'proposed' };
}
