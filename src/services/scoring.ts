import { Prisma } from '@prisma/client';
import { prisma } from './prisma';
import {
  DEFAULT_SCORING_PROFILE,
  MemberScore,
  ScoreBreakdown,
  ScoringProfile,
} from '../types';

export class ScoringService {
  constructor(private profile: ScoringProfile = DEFAULT_SCORING_PROFILE) {}

  /**
   * Compute reputation score for a specific member in a community
   *
   * Scoring formula:
   * 1. Fetch all signals for the member
   * 2. Apply signal type weights from the profile
   * 3. Compute weighted sum: Σ(signal.valueNumeric * signal.weight * typeWeight)
   * 4. Normalize by total weight to get final score
   * 5. Store breakdown for transparency
   */
  async computeMemberScore(
    memberId: string,
    communityId: string
  ): Promise<MemberScore | null> {
    const signals = await prisma.reputationSignal.findMany({
      where: { memberId, communityId },
      orderBy: { timestamp: 'desc' },
    });

    if (signals.length === 0) {
      return null;
    }

    // Calculate weighted sum
    let weightedSum = 0;
    let totalWeight = 0;
    const signalsByType: Record<string, number> = {};

    for (const signal of signals) {
      const typeWeight = this.profile.weights[signal.signalType] || 1.0;
      const effectiveWeight = signal.weight * typeWeight;

      weightedSum += signal.valueNumeric * effectiveWeight;
      totalWeight += effectiveWeight;

      signalsByType[signal.signalType] = (signalsByType[signal.signalType] || 0) + 1;
    }

    const scoreNumeric = totalWeight > 0 ? weightedSum / totalWeight : 0;
    const averageValue = signals.reduce((sum, s) => sum + s.valueNumeric, 0) / signals.length;

    const breakdown: ScoreBreakdown = {
      totalSignals: signals.length,
      signalsByType,
      weightedSum,
      averageValue,
      lastSignalTimestamp: signals[0]?.timestamp.toISOString() || null,
    };

    // Upsert the score
    const score = await prisma.reputationScore.upsert({
      where: {
        memberId_communityId: { memberId, communityId },
      },
      create: {
        memberId,
        communityId,
        scoreNumeric,
        breakdownJson: breakdown as unknown as Prisma.InputJsonValue,
        lastComputedAt: new Date(),
      },
      update: {
        scoreNumeric,
        breakdownJson: breakdown as unknown as Prisma.InputJsonValue,
        lastComputedAt: new Date(),
      },
    });

    return {
      memberId: score.memberId,
      communityId: score.communityId,
      scoreNumeric: score.scoreNumeric,
      lastComputedAt: score.lastComputedAt.toISOString(),
      breakdown: breakdown,
    };
  }

  /**
   * Compute scores for all members in a community
   */
  async computeCommunityScores(communityId: string): Promise<MemberScore[]> {
    const signals = await prisma.reputationSignal.findMany({
      where: { communityId },
      select: { memberId: true },
      distinct: ['memberId'],
    });

    const memberIds = signals.map((s) => s.memberId);
    const scores: MemberScore[] = [];

    for (const memberId of memberIds) {
      const score = await this.computeMemberScore(memberId, communityId);
      if (score) {
        scores.push(score);
      }
    }

    return scores;
  }

  /**
   * Get top N members by score in a community
   */
  async getTopScores(
    communityId: string | undefined,
    limit: number = 10
  ): Promise<MemberScore[]> {
    const where = communityId ? { communityId } : {};

    const topScores = await prisma.reputationScore.findMany({
      where,
      orderBy: { scoreNumeric: 'desc' },
      take: limit,
    });

    return topScores.map((score) => ({
      memberId: score.memberId,
      communityId: score.communityId,
      scoreNumeric: score.scoreNumeric,
      lastComputedAt: score.lastComputedAt.toISOString(),
      breakdown: score.breakdownJson as unknown as ScoreBreakdown,
    }));
  }

  /**
   * Get member score (from stored scores, not recomputed)
   */
  async getMemberScore(
    memberId: string,
    communityId: string
  ): Promise<MemberScore | null> {
    const score = await prisma.reputationScore.findUnique({
      where: {
        memberId_communityId: { memberId, communityId },
      },
    });

    if (!score) {
      return null;
    }

    return {
      memberId: score.memberId,
      communityId: score.communityId,
      scoreNumeric: score.scoreNumeric,
      lastComputedAt: score.lastComputedAt.toISOString(),
      breakdown: score.breakdownJson as unknown as ScoreBreakdown,
    };
  }
}

export const scoringService = new ScoringService();
