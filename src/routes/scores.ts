import { FastifyInstance } from 'fastify';
import { scoringService } from '../services/scoring';

export async function scoresRoutes(fastify: FastifyInstance) {
  /**
   * GET /api/members/:id/score
   * Get reputation score for a specific member
   */
  fastify.get<{
    Params: { id: string };
    Querystring: { communityId: string; recompute?: string };
  }>('/api/members/:id/score', async (request, reply) => {
    const { id } = request.params;
    const { communityId, recompute } = request.query;

    if (!communityId) {
      return reply.code(400).send({
        success: false,
        error: 'communityId query parameter is required',
      });
    }

    try {
      let score;

      if (recompute === 'true') {
        // Recompute the score on-demand
        score = await scoringService.computeMemberScore(id, communityId);
      } else {
        // Get cached score
        score = await scoringService.getMemberScore(id, communityId);

        // If no cached score, compute it
        if (!score) {
          score = await scoringService.computeMemberScore(id, communityId);
        }
      }

      if (!score) {
        return reply.code(404).send({
          success: false,
          error: 'No signals found for this member',
        });
      }

      return reply.send({
        success: true,
        score,
      });
    } catch (error) {
      if (error instanceof Error) {
        return reply.code(500).send({
          success: false,
          error: error.message,
        });
      }
      throw error;
    }
  });

  /**
   * GET /api/top
   * Get top members by reputation score
   */
  fastify.get<{
    Querystring: {
      communityId?: string;
      limit?: string;
    };
  }>('/api/top', async (request, reply) => {
    const { communityId, limit } = request.query;
    const limitNum = limit ? parseInt(limit, 10) : 10;

    if (limitNum < 1 || limitNum > 100) {
      return reply.code(400).send({
        success: false,
        error: 'limit must be between 1 and 100',
      });
    }

    try {
      const scores = await scoringService.getTopScores(communityId, limitNum);

      return reply.send({
        success: true,
        count: scores.length,
        scores,
      });
    } catch (error) {
      if (error instanceof Error) {
        return reply.code(500).send({
          success: false,
          error: error.message,
        });
      }
      throw error;
    }
  });

  /**
   * POST /api/scores/compute
   * Trigger score computation for a community or specific member
   */
  fastify.post<{
    Body: {
      communityId?: string;
      memberId?: string;
    };
  }>('/api/scores/compute', async (request, reply) => {
    const { communityId, memberId } = request.body as any;

    try {
      if (memberId && communityId) {
        // Compute for specific member
        const score = await scoringService.computeMemberScore(memberId, communityId);
        return reply.send({
          success: true,
          message: 'Score computed for member',
          score,
        });
      } else if (communityId) {
        // Compute for entire community
        const scores = await scoringService.computeCommunityScores(communityId);
        return reply.send({
          success: true,
          message: 'Scores computed for community',
          count: scores.length,
          scores,
        });
      } else {
        return reply.code(400).send({
          success: false,
          error: 'Either communityId or both memberId and communityId are required',
        });
      }
    } catch (error) {
      if (error instanceof Error) {
        return reply.code(500).send({
          success: false,
          error: error.message,
        });
      }
      throw error;
    }
  });
}
