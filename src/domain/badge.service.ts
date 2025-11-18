import { Prisma } from '@prisma/client';
import { prisma } from '../services/prisma';
import { CreateBadgeInput, AwardBadgeInput } from '../types/domain';
import { NotFoundError, ConflictError } from '../lib/errors';
import { logger } from '../lib/logger';
import { metrics } from '../lib/metrics';

export class BadgeService {
  /**
   * Create a new badge
   */
  async createBadge(data: CreateBadgeInput) {
    logger.info('Creating badge', { slug: data.slug, communityId: data.communityId });

    try {
      const badge = await prisma.badge.create({
        data: {
          ...data,
          criteriaJson: (data.criteriaJson || {}) as Prisma.InputJsonValue,
          metadata: (data.metadata || {}) as Prisma.InputJsonValue,
        },
      });

      metrics.incrementCounter('badge_created', { communityId: data.communityId });
      logger.info('Badge created successfully', { badgeId: badge.id });

      return badge;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictError(
            `Badge with slug "${data.slug}" already exists in this community`
          );
        }
      }
      throw error;
    }
  }

  /**
   * Get badge by ID
   */
  async getBadgeById(id: string) {
    const badge = await prisma.badge.findUnique({
      where: { id },
      include: {
        community: true,
        _count: {
          select: { awards: true },
        },
      },
    });

    if (!badge) {
      throw new NotFoundError(`Badge with ID ${id} not found`);
    }

    return badge;
  }

  /**
   * List badges
   */
  async listBadges(params: {
    communityId?: string;
    type?: string;
    isActive?: boolean;
    limit?: number;
    offset?: number;
  }) {
    const { communityId, type, isActive, limit = 50, offset = 0 } = params;

    const where: Prisma.BadgeWhereInput = {};

    if (communityId) {
      where.communityId = communityId;
    }

    if (type) {
      where.type = type as any;
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    const [badges, total] = await Promise.all([
      prisma.badge.findMany({
        where,
        take: limit,
        skip: offset,
        orderBy: { order: 'asc' },
        include: {
          community: true,
          _count: {
            select: { awards: true },
          },
        },
      }),
      prisma.badge.count({ where }),
    ]);

    return {
      badges,
      total,
      limit,
      offset,
      hasMore: offset + badges.length < total,
    };
  }

  /**
   * Award badge to member
   */
  async awardBadge(data: AwardBadgeInput & { awardedBy?: string }) {
    const { badgeId, memberId, reason, metadata, awardedBy } = data;

    logger.info('Awarding badge', { badgeId, memberId });

    // Check if badge exists and is active
    const badge = await prisma.badge.findUnique({
      where: { id: badgeId },
    });

    if (!badge) {
      throw new NotFoundError(`Badge with ID ${badgeId} not found`);
    }

    if (!badge.isActive) {
      throw new ConflictError('Cannot award inactive badge');
    }

    // Check if member exists
    const member = await prisma.member.findUnique({
      where: { id: memberId },
    });

    if (!member) {
      throw new NotFoundError(`Member with ID ${memberId} not found`);
    }

    // Check if badge already awarded
    const existingAward = await prisma.badgeAward.findUnique({
      where: {
        badgeId_memberId: { badgeId, memberId },
      },
    });

    if (existingAward) {
      throw new ConflictError('Badge already awarded to this member');
    }

    // Award the badge
    const award = await prisma.badgeAward.create({
      data: {
        badgeId,
        memberId,
        communityId: badge.communityId,
        awardedBy,
        reason,
        metadata: (metadata || {}) as Prisma.InputJsonValue,
      },
      include: {
        badge: true,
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

    metrics.incrementCounter('badge_awarded', {
      communityId: badge.communityId,
      badgeType: badge.type,
    });

    logger.info('Badge awarded successfully', {
      awardId: award.id,
      badgeId,
      memberId,
    });

    return award;
  }

  /**
   * Get member's badges
   */
  async getMemberBadges(memberId: string, communityId?: string) {
    const where: Prisma.BadgeAwardWhereInput = { memberId };

    if (communityId) {
      where.communityId = communityId;
    }

    const awards = await prisma.badgeAward.findMany({
      where,
      orderBy: { awardedAt: 'desc' },
      include: {
        badge: true,
        community: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    return awards;
  }

  /**
   * Get badge holders
   */
  async getBadgeHolders(badgeId: string, limit: number = 50) {
    const awards = await prisma.badgeAward.findMany({
      where: { badgeId },
      take: limit,
      orderBy: { awardedAt: 'asc' }, // First recipients first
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

    return awards.map((award) => ({
      member: award.member,
      awardedAt: award.awardedAt,
      reason: award.reason,
    }));
  }

  /**
   * Check if member is eligible for auto-award badges
   */
  async checkAutoAwardEligibility(memberId: string, communityId: string) {
    // Get all auto-award badges for this community
    const autoAwardBadges = await prisma.badge.findMany({
      where: {
        communityId,
        isActive: true,
        autoAward: true,
      },
    });

    // Get member's current score
    const score = await prisma.reputationScore.findUnique({
      where: {
        memberId_communityId: { memberId, communityId },
      },
    });

    if (!score) {
      return [];
    }

    const eligibleBadges: typeof autoAwardBadges = [];

    for (const badge of autoAwardBadges) {
      // Check if already awarded
      const existingAward = await prisma.badgeAward.findUnique({
        where: {
          badgeId_memberId: { badgeId: badge.id, memberId },
        },
      });

      if (existingAward) {
        continue;
      }

      // Check criteria
      let isEligible = true;

      if (badge.minScore !== null && score.scoreNumeric < badge.minScore) {
        isEligible = false;
      }

      if (badge.minSignals !== null) {
        const signalCount = await prisma.reputationSignal.count({
          where: { memberId, communityId },
        });
        if (signalCount < badge.minSignals) {
          isEligible = false;
        }
      }

      if (isEligible) {
        eligibleBadges.push(badge);
      }
    }

    return eligibleBadges;
  }

  /**
   * Process auto-awards for a member
   */
  async processAutoAwards(memberId: string, communityId: string) {
    const eligibleBadges = await this.checkAutoAwardEligibility(memberId, communityId);

    const awards = [];

    for (const badge of eligibleBadges) {
      try {
        const award = await this.awardBadge({
          badgeId: badge.id,
          memberId,
          reason: 'Automatically awarded based on criteria',
          awardedBy: 'system',
        });
        awards.push(award);
      } catch (error) {
        logger.error('Failed to auto-award badge', error, {
          badgeId: badge.id,
          memberId,
        });
      }
    }

    return awards;
  }
}

export const badgeService = new BadgeService();
