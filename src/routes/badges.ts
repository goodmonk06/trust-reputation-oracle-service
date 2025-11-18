import { FastifyInstance } from 'fastify';
import { badgeService } from '../domain/badge.service';
import { CreateBadgeSchema, AwardBadgeSchema } from '../types/domain';

export async function badgesRoutes(fastify: FastifyInstance) {
  /**
   * POST /api/badges
   * Create a new badge
   */
  fastify.post('/api/badges', async (request, reply) => {
    const data = CreateBadgeSchema.parse(request.body);
    const badge = await badgeService.createBadge(data);

    return reply.code(201).send({
      success: true,
      badge,
    });
  });

  /**
   * GET /api/badges
   * List badges
   */
  fastify.get<{
    Querystring: {
      communityId?: string;
      type?: string;
      isActive?: string;
      limit?: string;
      offset?: string;
    };
  }>('/api/badges', async (request) => {
    const { communityId, type, isActive, limit, offset } = request.query;

    const result = await badgeService.listBadges({
      communityId,
      type,
      isActive: isActive === 'true' ? true : isActive === 'false' ? false : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });

    return {
      success: true,
      ...result,
    };
  });

  /**
   * GET /api/badges/:id
   * Get badge by ID
   */
  fastify.get<{
    Params: { id: string };
  }>('/api/badges/:id', async (request) => {
    const { id } = request.params;
    const badge = await badgeService.getBadgeById(id);

    return {
      success: true,
      badge,
    };
  });

  /**
   * GET /api/badges/:id/holders
   * Get badge holders
   */
  fastify.get<{
    Params: { id: string };
    Querystring: { limit?: string };
  }>('/api/badges/:id/holders', async (request) => {
    const { id } = request.params;
    const limit = request.query.limit ? parseInt(request.query.limit, 10) : 50;

    const holders = await badgeService.getBadgeHolders(id, limit);

    return {
      success: true,
      holders,
      count: holders.length,
    };
  });

  /**
   * POST /api/badges/award
   * Award a badge to a member
   */
  fastify.post('/api/badges/award', async (request, reply) => {
    const data = AwardBadgeSchema.parse(request.body);
    const award = await badgeService.awardBadge(data);

    return reply.code(201).send({
      success: true,
      message: 'Badge awarded successfully',
      award,
    });
  });

  /**
   * GET /api/members/:memberId/badges
   * Get member's badges
   */
  fastify.get<{
    Params: { memberId: string };
    Querystring: { communityId?: string };
  }>('/api/members/:memberId/badges', async (request) => {
    const { memberId } = request.params;
    const { communityId } = request.query;

    const badges = await badgeService.getMemberBadges(memberId, communityId);

    return {
      success: true,
      badges,
      count: badges.length,
    };
  });

  /**
   * POST /api/members/:memberId/badges/check-eligibility
   * Check auto-award eligibility for a member
   */
  fastify.post<{
    Params: { memberId: string };
    Body: { communityId: string };
  }>('/api/members/:memberId/badges/check-eligibility', async (request) => {
    const { memberId } = request.params;
    const { communityId } = request.body as any;

    const eligibleBadges = await badgeService.checkAutoAwardEligibility(memberId, communityId);

    return {
      success: true,
      eligibleBadges,
      count: eligibleBadges.length,
    };
  });

  /**
   * POST /api/members/:memberId/badges/process-auto-awards
   * Process auto-awards for a member
   */
  fastify.post<{
    Params: { memberId: string };
    Body: { communityId: string };
  }>('/api/members/:memberId/badges/process-auto-awards', async (request, reply) => {
    const { memberId } = request.params;
    const { communityId } = request.body as any;

    const awards = await badgeService.processAutoAwards(memberId, communityId);

    return reply.code(201).send({
      success: true,
      message: `Processed ${awards.length} auto-awards`,
      awards,
    });
  });
}
