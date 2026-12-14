import { z } from 'zod';
import { normalizePortfolioUrl } from './portfolio-url';

export const JobStatusSchema = z.enum(['draft', 'open', 'cancelled', 'closed']);
export const ProposalStatusSchema = z.enum(['submitted', 'withdrawn', 'accepted', 'declined']);
export const ProjectStatusSchema = z.enum(['discussion', 'accepted', 'in_progress', 'in_review', 'completed', 'cancelled']);

export const CreateJobSchema = z.object({
  snapshotId: z.string().trim().min(5).max(100),
  title: z.string().trim().min(3).max(120),
  summary: z.string().trim().min(20).max(1200),
  projectType: z.string().trim().min(2).max(80),
  scope: z.string().trim().min(2).max(300),
  timeline: z.string().trim().min(2).max(100),
}).strict();

export const CreateProposalSchema = z.object({
  jobId: z.string().trim().min(5).max(100),
  price: z.number().int().min(1).max(100000),
  currency: z.enum(['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']),
  timeline: z.string().trim().min(2).max(100),
  message: z.string().trim().min(20).max(3000),
  portfolioLinks: z.array(
    z.preprocess(
      (value) => typeof value === 'string' ? normalizePortfolioUrl(value) ?? value : value,
      z.string().url().max(500),
    ),
  ).max(5).default([]),
}).strict();

export const ProjectStatusPatchSchema = z.object({
  status: ProjectStatusSchema,
  note: z.string().trim().max(500).optional(),
}).strict();

export interface JobRecord {
  id: string;
  clientUserId: string;
  snapshotId: string;
  title: string;
  summary: string;
  projectType: string;
  scope: string;
  timeline: string;
  briefVersion: number;
  status: z.infer<typeof JobStatusSchema>;
  createdAt: string;
  updatedAt: string;
}

export interface ProposalRecord {
  id: string;
  jobId: string;
  clientUserId: string;
  freelancerUserId: string;
  freelancerName: string;
  price: number;
  currency: z.infer<typeof CreateProposalSchema.shape.currency>;
  timeline: string;
  message: string;
  portfolioLinks: string[];
  status: z.infer<typeof ProposalStatusSchema>;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectRecord {
  id: string;
  jobId: string;
  snapshotId: string;
  clientUserId: string;
  freelancerUserId: string;
  proposalId: string;
  conversationId?: string;
  baselineId?: string;
  currency?: z.infer<typeof CreateProposalSchema.shape.currency>;
  status: z.infer<typeof ProjectStatusSchema>;
  revisionRound: number;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  actorUserId?: string;
  type: 'job' | 'proposal' | 'acceptance' | 'message' | 'brief_edit' | 'status';
  title: string;
  body: string;
  link?: string;
  read: boolean;
  createdAt: string;
}
