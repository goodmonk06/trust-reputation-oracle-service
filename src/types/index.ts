import { z } from 'zod';

export const SignalTypeSchema = z.enum([
  'attendance',
  'feedback',
  'transaction',
  'endorsement',
  'contribution',
  'penalty',
  'other',
]);

export type SignalType = z.infer<typeof SignalTypeSchema>;

export const IngestSignalSchema = z.object({
  memberId: z.string().min(1),
  communityId: z.string().min(1),
  signalType: SignalTypeSchema,
  valueNumeric: z.number(),
  weight: z.number().positive().default(1.0),
  timestamp: z.string().datetime().optional(),
  metaJson: z.record(z.unknown()).optional(),
});

export type IngestSignalInput = z.infer<typeof IngestSignalSchema>;

export interface ScoreBreakdown {
  totalSignals: number;
  signalsByType: Record<string, number>;
  weightedSum: number;
  averageValue: number;
  lastSignalTimestamp: string | null;
}

export interface MemberScore {
  memberId: string;
  communityId: string;
  scoreNumeric: number;
  lastComputedAt: string;
  breakdown: ScoreBreakdown;
}

export interface ScoringProfile {
  name: string;
  weights: Record<SignalType, number>;
  decayFactor?: number; // Time decay (optional)
  minSignalsRequired?: number;
}

export const DEFAULT_SCORING_PROFILE: ScoringProfile = {
  name: 'default',
  weights: {
    attendance: 1.0,
    feedback: 1.5,
    transaction: 2.0,
    endorsement: 2.5,
    contribution: 2.5,
    penalty: -1.0,
    other: 0.5,
  },
  minSignalsRequired: 1,
};
