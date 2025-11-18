import { Prisma } from '@prisma/client';
import { prisma } from '../services/prisma';
import { CreateCommunityInput, UpdateCommunityInput } from '../types/domain';
import { NotFoundError, ConflictError } from '../lib/errors';
import { logger } from '../lib/logger';
import { metrics } from '../lib/metrics';

export class CommunityService {
  /**
   * Create a new community
   */
  async createCommunity(data: CreateCommunityInput) {
    logger.info('Creating community', { slug: data.slug });

    try {
      const community = await prisma.community.create({
        data: {
          ...data,
          settings: (data.settings || {}) as Prisma.InputJsonValue,
          metadata: (data.metadata || {}) as Prisma.InputJsonValue,
        },
      });

      metrics.incrementCounter('community_created', { status: 'success' });
      logger.info('Community created successfully', { communityId: community.id });

      return community;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictError(`Community with slug "${data.slug}" already exists`);
        }
      }
      throw error;
    }
  }

  /**
   * Get community by ID
   */
  async getCommunityById(id: string, includeStats: boolean = false) {
    const community = await prisma.community.findUnique({
      where: { id },
      include: {
        policies: includeStats,
        thresholds: includeStats ? { orderBy: { order: 'asc' } } : false,
        badges: includeStats ? { where: { isActive: true } } : false,
      },
    });

    if (!community) {
      throw new NotFoundError(`Community with ID ${id} not found`);
    }

    if (includeStats) {
      const stats = await this.getCommunityStats(id);
      return { ...community, stats };
    }

    return community;
  }

  /**
   * Get community by slug
   */
  async getCommunityBySlug(slug: string) {
    const community = await prisma.community.findUnique({
      where: { slug },
    });

    if (!community) {
      throw new NotFoundError(`Community with slug "${slug}" not found`);
    }

    return community;
  }

  /**
   * List communities
   */
  async listCommunities(params: {
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }) {
    const { status, search, limit = 50, offset = 0 } = params;

    const where: Prisma.CommunityWhereInput = {};

    if (status) {
      where.status = status as any;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [communities, total] = await Promise.all([
      prisma.community.findMany({
        where,
        take: limit,
        skip: offset,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.community.count({ where }),
    ]);

    return {
      communities,
      total,
      limit,
      offset,
      hasMore: offset + communities.length < total,
    };
  }

  /**
   * Update community
   */
  async updateCommunity(id: string, data: UpdateCommunityInput) {
    logger.info('Updating community', { communityId: id });

    await this.getCommunityById(id);

    const community = await prisma.community.update({
      where: { id },
      data: {
        ...data,
        settings: data.settings ? (data.settings as Prisma.InputJsonValue) : undefined,
        metadata: data.metadata ? (data.metadata as Prisma.InputJsonValue) : undefined,
      },
    });

    metrics.incrementCounter('community_updated');
    logger.info('Community updated successfully', { communityId: id });

    return community;
  }

  /**
   * Archive community
   */
  async archiveCommunity(id: string) {
    return this.updateCommunity(id, { status: 'archived' });
  }

  /**
   * Get community statistics
   */
  async getCommunityStats(communityId: string) {
    const [memberCount, signalCount, badgeCount, policyCount] = await Promise.all([
      prisma.reputationScore.count({
        where: { communityId },
      }),
      prisma.reputationSignal.count({ where: { communityId } }),
      prisma.badge.count({ where: { communityId, isActive: true } }),
      prisma.reputationPolicy.count({ where: { communityId, isActive: true } }),
    ]);

    const avgScore = await prisma.reputationScore.aggregate({
      where: { communityId },
      _avg: { scoreNumeric: true },
    });

    return {
      totalMembers: memberCount,
      totalSignals: signalCount,
      totalBadges: badgeCount,
      totalPolicies: policyCount,
      averageScore: avgScore._avg.scoreNumeric || 0,
    };
  }

  /**
   * Get community leaderboard
   */
  async getCommunityLeaderboard(communityId: string, limit: number = 10) {
    const scores = await prisma.reputationScore.findMany({
      where: { communityId, status: 'active' },
      orderBy: { scoreNumeric: 'desc' },
      take: limit,
      include: {
        member: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
    });

    return scores.map((score, index) => ({
      rank: index + 1,
      member: score.member,
      score: score.scoreNumeric,
      percentile: score.percentile,
      lastUpdated: score.lastComputedAt,
    }));
  }

  /**
   * Get community members
   */
  async getCommunityMembers(params: {
    communityId: string;
    limit?: number;
    offset?: number;
  }) {
    const { communityId, limit = 50, offset = 0 } = params;

    const scores = await prisma.reputationScore.findMany({
      where: { communityId },
      take: limit,
      skip: offset,
      orderBy: { scoreNumeric: 'desc' },
      include: {
        member: true,
      },
    });

    const total = await prisma.reputationScore.count({ where: { communityId } });

    return {
      members: scores.map((s) => ({
        ...s.member,
        score: s.scoreNumeric,
        rank: s.rank,
      })),
      total,
      limit,
      offset,
      hasMore: offset + scores.length < total,
    };
  }
}

export const communityService = new CommunityService();
