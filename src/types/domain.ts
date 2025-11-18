import { z } from 'zod';

// ============================================================================
// MEMBER TYPES
// ============================================================================

export const MemberStatusSchema = z.enum(['active', 'inactive', 'suspended', 'banned']);
export type MemberStatus = z.infer<typeof MemberStatusSchema>;

export const CreateMemberSchema = z.object({
  externalId: z.string().optional(),
  email: z.string().email().optional(),
  username: z.string().min(3).max(50),
  displayName: z.string().min(1).max(100).optional(),
  avatarUrl: z.string().url().optional(),
  bio: z.string().max(500).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const UpdateMemberSchema = z.object({
  displayName: z.string().min(1).max(100).optional(),
  avatarUrl: z.string().url().optional(),
  bio: z.string().max(500).optional(),
  status: MemberStatusSchema.optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type CreateMemberInput = z.infer<typeof CreateMemberSchema>;
export type UpdateMemberInput = z.infer<typeof UpdateMemberSchema>;

// ============================================================================
// COMMUNITY TYPES
// ============================================================================

export const CommunityStatusSchema = z.enum(['active', 'archived', 'private']);
export type CommunityStatus = z.infer<typeof CommunityStatusSchema>;

export const CreateCommunitySchema = z.object({
  slug: z.string().min(3).max(50).regex(/^[a-z0-9-]+$/),
  name: z.string().min(1).max(100),
  description: z.string().max(1000).optional(),
  logoUrl: z.string().url().optional(),
  website: z.string().url().optional(),
  settings: z.record(z.unknown()).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const UpdateCommunitySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(1000).optional(),
  logoUrl: z.string().url().optional(),
  website: z.string().url().optional(),
  status: CommunityStatusSchema.optional(),
  settings: z.record(z.unknown()).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type CreateCommunityInput = z.infer<typeof CreateCommunitySchema>;
export type UpdateCommunityInput = z.infer<typeof UpdateCommunitySchema>;

// ============================================================================
// BADGE TYPES
// ============================================================================

export const BadgeTypeSchema = z.enum(['achievement', 'milestone', 'role', 'special']);
export type BadgeType = z.infer<typeof BadgeTypeSchema>;

export const CreateBadgeSchema = z.object({
  communityId: z.string(),
  slug: z.string().min(3).max(50).regex(/^[a-z0-9-]+$/),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  type: BadgeTypeSchema.default('achievement'),
  imageUrl: z.string().url().optional(),
  color: z.string().optional(),
  criteriaJson: z.record(z.unknown()).optional(),
  minScore: z.number().optional(),
  minSignals: z.number().int().optional(),
  autoAward: z.boolean().default(false),
  order: z.number().int().default(0),
  metadata: z.record(z.unknown()).optional(),
});

export const AwardBadgeSchema = z.object({
  badgeId: z.string(),
  memberId: z.string(),
  reason: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type CreateBadgeInput = z.infer<typeof CreateBadgeSchema>;
export type AwardBadgeInput = z.infer<typeof AwardBadgeSchema>;

// ============================================================================
// REPUTATION POLICY TYPES
// ============================================================================

export const CreateReputationPolicySchema = z.object({
  communityId: z.string(),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  weights: z.record(z.number()),
  decayFactor: z.number().positive().optional(),
  minSignals: z.number().int().min(0).default(1),
  maxSignalAge: z.number().int().positive().optional(),
  normalization: z.string().default('weighted_average'),
  customAlgorithm: z.string().optional(),
  isDefault: z.boolean().default(false),
  metadata: z.record(z.unknown()).optional(),
});

export type CreateReputationPolicyInput = z.infer<typeof CreateReputationPolicySchema>;

// ============================================================================
// REPUTATION THRESHOLD TYPES
// ============================================================================

export const CreateReputationThresholdSchema = z.object({
  communityId: z.string(),
  name: z.string().min(1).max(50),
  minScore: z.number(),
  maxScore: z.number().optional(),
  color: z.string().optional(),
  icon: z.string().optional(),
  description: z.string().max(500).optional(),
  benefits: z.record(z.unknown()).optional(),
  order: z.number().int().default(0),
});

export type CreateReputationThresholdInput = z.infer<typeof CreateReputationThresholdSchema>;

// ============================================================================
// MEMBER ROLE TYPES
// ============================================================================

export const CreateMemberRoleSchema = z.object({
  memberId: z.string(),
  communityId: z.string(),
  role: z.string().min(1).max(50),
  level: z.number().int().min(1).default(1),
  grantedBy: z.string().optional(),
  expiresAt: z.string().datetime().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type CreateMemberRoleInput = z.infer<typeof CreateMemberRoleSchema>;
