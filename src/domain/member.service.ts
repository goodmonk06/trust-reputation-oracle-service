import { Prisma } from '@prisma/client';
import { prisma } from '../services/prisma';
import { CreateMemberInput, UpdateMemberInput } from '../types/domain';
import { NotFoundError, ConflictError } from '../lib/errors';
import { logger } from '../lib/logger';
import { metrics } from '../lib/metrics';

export class MemberService {
  /**
   * Create a new member
   */
  async createMember(data: CreateMemberInput) {
    logger.info('Creating member', { username: data.username });

    try {
      const member = await prisma.member.create({
        data: {
          ...data,
          metadata: (data.metadata || {}) as Prisma.InputJsonValue,
        },
      });

      metrics.incrementCounter('member_created', { status: 'success' });
      logger.info('Member created successfully', { memberId: member.id });

      return member;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          const field = (error.meta?.target as string[])?.[0] || 'field';
          throw new ConflictError(`Member with this ${field} already exists`);
        }
      }
      throw error;
    }
  }

  /**
   * Get member by ID
   */
  async getMemberById(id: string, includeRelations: boolean = false) {
    const member = await prisma.member.findUnique({
      where: { id },
      include: includeRelations
        ? {
            scores: {
              include: {
                community: true,
              },
            },
            badgeAwards: {
              include: {
                badge: true,
              },
            },
            roles: {
              where: { isActive: true },
              include: {
                community: true,
              },
            },
          }
        : undefined,
    });

    if (!member) {
      throw new NotFoundError(`Member with ID ${id} not found`);
    }

    return member;
  }

  /**
   * Get member by username
   */
  async getMemberByUsername(username: string) {
    const member = await prisma.member.findUnique({
      where: { username },
    });

    if (!member) {
      throw new NotFoundError(`Member with username ${username} not found`);
    }

    return member;
  }

  /**
   * List members with pagination and filters
   */
  async listMembers(params: {
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }) {
    const { status, search, limit = 50, offset = 0 } = params;

    const where: Prisma.MemberWhereInput = {};

    if (status) {
      where.status = status as any;
    }

    if (search) {
      where.OR = [
        { username: { contains: search, mode: 'insensitive' } },
        { displayName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [members, total] = await Promise.all([
      prisma.member.findMany({
        where,
        take: limit,
        skip: offset,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.member.count({ where }),
    ]);

    return {
      members,
      total,
      limit,
      offset,
      hasMore: offset + members.length < total,
    };
  }

  /**
   * Update member
   */
  async updateMember(id: string, data: UpdateMemberInput) {
    logger.info('Updating member', { memberId: id });

    // Check if member exists
    await this.getMemberById(id);

    const member = await prisma.member.update({
      where: { id },
      data: {
        ...data,
        metadata: data.metadata ? (data.metadata as Prisma.InputJsonValue) : undefined,
      },
    });

    metrics.incrementCounter('member_updated');
    logger.info('Member updated successfully', { memberId: id });

    return member;
  }

  /**
   * Deactivate member
   */
  async deactivateMember(id: string) {
    return this.updateMember(id, { status: 'inactive' });
  }

  /**
   * Suspend member
   */
  async suspendMember(id: string) {
    return this.updateMember(id, { status: 'suspended' });
  }

  /**
   * Activate member
   */
  async activateMember(id: string) {
    return this.updateMember(id, { status: 'active' });
  }

  /**
   * Delete member (soft delete by deactivating)
   */
  async deleteMember(id: string) {
    logger.warn('Deleting member', { memberId: id });

    await this.getMemberById(id);

    // Soft delete by setting status to inactive
    await this.deactivateMember(id);

    metrics.incrementCounter('member_deleted');
  }

  /**
   * Get member statistics
   */
  async getMemberStats(id: string) {
    const member = await this.getMemberById(id);

    const [signalCount, scoreCount, badgeCount, roleCount] = await Promise.all([
      prisma.reputationSignal.count({ where: { memberId: id } }),
      prisma.reputationScore.count({ where: { memberId: id } }),
      prisma.badgeAward.count({ where: { memberId: id } }),
      prisma.memberRole.count({ where: { memberId: id, isActive: true } }),
    ]);

    return {
      member,
      stats: {
        signalsReceived: signalCount,
        communitiesParticipated: scoreCount,
        badgesEarned: badgeCount,
        activeRoles: roleCount,
      },
    };
  }
}

export const memberService = new MemberService();
