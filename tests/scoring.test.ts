import { describe, it, expect } from 'vitest';
import { DEFAULT_SCORING_PROFILE } from '../src/types';

describe('Scoring Logic', () => {
  describe('DEFAULT_SCORING_PROFILE', () => {
    it('should have correct signal type weights', () => {
      expect(DEFAULT_SCORING_PROFILE.weights.attendance).toBe(1.0);
      expect(DEFAULT_SCORING_PROFILE.weights.feedback).toBe(1.5);
      expect(DEFAULT_SCORING_PROFILE.weights.transaction).toBe(2.0);
      expect(DEFAULT_SCORING_PROFILE.weights.endorsement).toBe(2.5);
      expect(DEFAULT_SCORING_PROFILE.weights.other).toBe(0.5);
    });

    it('should prioritize endorsements over other signal types', () => {
      expect(DEFAULT_SCORING_PROFILE.weights.endorsement).toBeGreaterThan(
        DEFAULT_SCORING_PROFILE.weights.transaction
      );
      expect(DEFAULT_SCORING_PROFILE.weights.transaction).toBeGreaterThan(
        DEFAULT_SCORING_PROFILE.weights.feedback
      );
      expect(DEFAULT_SCORING_PROFILE.weights.feedback).toBeGreaterThan(
        DEFAULT_SCORING_PROFILE.weights.attendance
      );
    });
  });

  describe('Weighted Score Computation', () => {
    it('should compute correct weighted score', () => {
      // Simulate: 1 attendance (value: 10, weight: 1.0, typeWeight: 1.0)
      //           1 endorsement (value: 10, weight: 1.0, typeWeight: 2.5)
      // Expected: (10 * 1.0 * 1.0 + 10 * 1.0 * 2.5) / (1.0 + 2.5) = 35 / 3.5 = 10

      const signals = [
        { value: 10, weight: 1.0, typeWeight: 1.0 },
        { value: 10, weight: 1.0, typeWeight: 2.5 },
      ];

      let weightedSum = 0;
      let totalWeight = 0;

      for (const signal of signals) {
        const effectiveWeight = signal.weight * signal.typeWeight;
        weightedSum += signal.value * effectiveWeight;
        totalWeight += effectiveWeight;
      }

      const score = weightedSum / totalWeight;
      expect(score).toBe(10);
    });

    it('should handle varying signal values', () => {
      // Simulate: 1 feedback (value: 8, weight: 1.0, typeWeight: 1.5)
      //           1 transaction (value: 6, weight: 1.0, typeWeight: 2.0)
      // Expected: (8 * 1.5 + 6 * 2.0) / (1.5 + 2.0) = 24 / 3.5 ≈ 6.857

      const signals = [
        { value: 8, weight: 1.0, typeWeight: 1.5 },
        { value: 6, weight: 1.0, typeWeight: 2.0 },
      ];

      let weightedSum = 0;
      let totalWeight = 0;

      for (const signal of signals) {
        const effectiveWeight = signal.weight * signal.typeWeight;
        weightedSum += signal.value * effectiveWeight;
        totalWeight += effectiveWeight;
      }

      const score = weightedSum / totalWeight;
      expect(score).toBeCloseTo(6.857, 2);
    });

    it('should handle custom signal weights', () => {
      // Simulate: 1 attendance (value: 10, weight: 2.0, typeWeight: 1.0)
      // Expected: (10 * 2.0 * 1.0) / 2.0 = 10

      const signals = [{ value: 10, weight: 2.0, typeWeight: 1.0 }];

      let weightedSum = 0;
      let totalWeight = 0;

      for (const signal of signals) {
        const effectiveWeight = signal.weight * signal.typeWeight;
        weightedSum += signal.value * effectiveWeight;
        totalWeight += effectiveWeight;
      }

      const score = weightedSum / totalWeight;
      expect(score).toBe(10);
    });
  });

  describe('Edge Cases', () => {
    it('should return 0 for no signals', () => {
      const signals: any[] = [];
      let weightedSum = 0;
      let totalWeight = 0;

      for (const signal of signals) {
        const effectiveWeight = signal.weight * signal.typeWeight;
        weightedSum += signal.value * effectiveWeight;
        totalWeight += effectiveWeight;
      }

      const score = totalWeight > 0 ? weightedSum / totalWeight : 0;
      expect(score).toBe(0);
    });

    it('should handle single signal', () => {
      const signals = [{ value: 7, weight: 1.0, typeWeight: 1.5 }];

      let weightedSum = 0;
      let totalWeight = 0;

      for (const signal of signals) {
        const effectiveWeight = signal.weight * signal.typeWeight;
        weightedSum += signal.value * effectiveWeight;
        totalWeight += effectiveWeight;
      }

      const score = weightedSum / totalWeight;
      expect(score).toBe(7);
    });
  });
});
