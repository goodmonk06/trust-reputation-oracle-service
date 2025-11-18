import { FastifyInstance } from 'fastify';
import { communityService } from '../domain/community.service';
import { CreateCommunitySchema, UpdateCommunitySchema } from '../types/domain';

export async function communitiesRoutes(fastify: FastifyInstance) {
  /**
   * POST /api/communities
   * Create a new community
   */
  fastify.post('/api/communities', async (request, reply) => {
    const data = CreateCommunitySchema.parse(request.body);
    const community = await communityService.createCommunity(data);

    return reply.code(201).send({
      success: true,
      community,
    });
  });

  /**
   * GET /api/communities
   * List communities
   */
  fastify.get<{
    Querystring: {
      status?: string;
      search?: string;
      limit?: string;
      offset?: string;
    };
  }>('/api/communities', async (request) => {
    const { status, search, limit, offset } = request.query;

    const result = await communityService.listCommunities({
      status,
      search,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });

    return {
      success: true,
      ...result,
    };
  });

  /**
   * GET /api/communities/:id
   * Get community by ID
   */
  fastify.get<{
    Params: { id: string };
    Querystring: { includeStats?: string };
  }>('/api/communities/:id', async (request) => {
    const { id } = request.params;
    const includeStats = request.query.includeStats === 'true';

    const community = await communityService.getCommunityById(id, includeStats);

    return {
      success: true,
      community,
    };
  });

  /**
   * GET /api/communities/slug/:slug
   * Get community by slug
   */
  fastify.get<{
    Params: { slug: string };
  }>('/api/communities/slug/:slug', async (request) => {
    const { slug } = request.params;
    const community = await communityService.getCommunityBySlug(slug);

    return {
      success: true,
      community,
    };
  });

  /**
   * GET /api/communities/:id/stats
   * Get community statistics
   */
  fastify.get<{
    Params: { id: string };
  }>('/api/communities/:id/stats', async (request) => {
    const { id } = request.params;
    const stats = await communityService.getCommunityStats(id);

    return {
      success: true,
      stats,
    };
  });

  /**
   * GET /api/communities/:id/leaderboard
   * Get community leaderboard
   */
  fastify.get<{
    Params: { id: string };
    Querystring: { limit?: string };
  }>('/api/communities/:id/leaderboard', async (request) => {
    const { id } = request.params;
    const limit = request.query.limit ? parseInt(request.query.limit, 10) : 10;

    const leaderboard = await communityService.getCommunityLeaderboard(id, limit);

    return {
      success: true,
      leaderboard,
    };
  });

  /**
   * GET /api/communities/:id/members
   * Get community members
   */
  fastify.get<{
    Params: { id: string };
    Querystring: { limit?: string; offset?: string };
  }>('/api/communities/:id/members', async (request) => {
    const { id } = request.params;
    const { limit, offset } = request.query;

    const result = await communityService.getCommunityMembers({
      communityId: id,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });

    return {
      success: true,
      ...result,
    };
  });

  /**
   * PATCH /api/communities/:id
   * Update community
   */
  fastify.patch<{
    Params: { id: string };
  }>('/api/communities/:id', async (request) => {
    const { id } = request.params;
    const data = UpdateCommunitySchema.parse(request.body);

    const community = await communityService.updateCommunity(id, data);

    return {
      success: true,
      community,
    };
  });

  /**
   * POST /api/communities/:id/archive
   * Archive community
   */
  fastify.post<{
    Params: { id: string };
  }>('/api/communities/:id/archive', async (request) => {
    const { id } = request.params;
    const community = await communityService.archiveCommunity(id);

    return {
      success: true,
      message: 'Community archived successfully',
      community,
    };
  });
}
