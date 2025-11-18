import { FastifyInstance } from 'fastify';
import { Prisma } from '@prisma/client';
import { prisma } from '../services/prisma';
import { scoringService } from '../services/scoring';
import { IngestSignalSchema } from '../types';

export async function signalsRoutes(fastify: FastifyInstance) {
  /**
   * POST /api/signals/ingest
   * Ingest a new reputation signal
   */
  fastify.post('/api/signals/ingest', async (request, reply) => {
    try {
      const data = IngestSignalSchema.parse(request.body);

      const signal = await prisma.reputationSignal.create({
        data: {
          memberId: data.memberId,
          communityId: data.communityId,
          signalType: data.signalType,
          valueNumeric: data.valueNumeric,
          weight: data.weight,
          timestamp: data.timestamp ? new Date(data.timestamp) : new Date(),
          metaJson: (data.metaJson || {}) as Prisma.InputJsonValue,
        },
      });

      // Automatically recompute the member's score
      const score = await scoringService.computeMemberScore(
        data.memberId,
        data.communityId
      );

      return reply.code(201).send({
        success: true,
        signal: {
          id: signal.id,
          memberId: signal.memberId,
          communityId: signal.communityId,
          signalType: signal.signalType,
          valueNumeric: signal.valueNumeric,
          weight: signal.weight,
          timestamp: signal.timestamp.toISOString(),
        },
        updatedScore: score,
      });
    } catch (error) {
      if (error instanceof Error) {
        return reply.code(400).send({
          success: false,
          error: error.message,
        });
      }
      throw error;
    }
  });

  /**
   * GET /api/signals
   * Get signals with optional filters
   */
  fastify.get<{
    Querystring: {
      memberId?: string;
      communityId?: string;
      signalType?: string;
      limit?: string;
    };
  }>('/api/signals', async (request, reply) => {
    const { memberId, communityId, signalType, limit } = request.query;

    const where: any = {};
    if (memberId) where.memberId = memberId;
    if (communityId) where.communityId = communityId;
    if (signalType) where.signalType = signalType;

    const signals = await prisma.reputationSignal.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: limit ? parseInt(limit, 10) : 100,
    });

    return reply.send({
      success: true,
      count: signals.length,
      signals: signals.map((s) => ({
        id: s.id,
        memberId: s.memberId,
        communityId: s.communityId,
        signalType: s.signalType,
        valueNumeric: s.valueNumeric,
        weight: s.weight,
        timestamp: s.timestamp.toISOString(),
        metaJson: s.metaJson,
      })),
    });
  });
}
