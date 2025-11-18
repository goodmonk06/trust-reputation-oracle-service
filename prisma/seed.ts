import { PrismaClient, SignalType } from '@prisma/client';

const prisma = new PrismaClient();

interface SeedSignal {
  memberId: string;
  communityId: string;
  signalType: SignalType;
  valueNumeric: number;
  weight: number;
  daysAgo: number;
  meta?: Record<string, any>;
}

async function main() {
  console.log('🌱 Seeding database...');

  // Clear existing data
  await prisma.reputationScore.deleteMany();
  await prisma.reputationSignal.deleteMany();

  const communityId = 'community-alpha';
  const members = ['alice', 'bob', 'charlie', 'diana', 'eve'];

  // Define seed signals for different members
  const signals: SeedSignal[] = [
    // Alice - Very active and highly rated
    { memberId: 'alice', communityId, signalType: 'attendance', valueNumeric: 10, weight: 1.0, daysAgo: 1, meta: { event: 'weekly-meetup' } },
    { memberId: 'alice', communityId, signalType: 'attendance', valueNumeric: 10, weight: 1.0, daysAgo: 8, meta: { event: 'weekly-meetup' } },
    { memberId: 'alice', communityId, signalType: 'attendance', valueNumeric: 10, weight: 1.0, daysAgo: 15, meta: { event: 'weekly-meetup' } },
    { memberId: 'alice', communityId, signalType: 'feedback', valueNumeric: 9, weight: 1.5, daysAgo: 3, meta: { rating: 9, comment: 'Excellent contribution' } },
    { memberId: 'alice', communityId, signalType: 'feedback', valueNumeric: 8, weight: 1.5, daysAgo: 10, meta: { rating: 8, comment: 'Great work' } },
    { memberId: 'alice', communityId, signalType: 'transaction', valueNumeric: 100, weight: 2.0, daysAgo: 5, meta: { type: 'project-completion', amount: 100 } },
    { memberId: 'alice', communityId, signalType: 'endorsement', valueNumeric: 10, weight: 2.5, daysAgo: 7, meta: { endorsedBy: 'bob', skill: 'leadership' } },
    { memberId: 'alice', communityId, signalType: 'endorsement', valueNumeric: 10, weight: 2.5, daysAgo: 12, meta: { endorsedBy: 'charlie', skill: 'technical' } },

    // Bob - Regular participant
    { memberId: 'bob', communityId, signalType: 'attendance', valueNumeric: 8, weight: 1.0, daysAgo: 2, meta: { event: 'weekly-meetup' } },
    { memberId: 'bob', communityId, signalType: 'attendance', valueNumeric: 9, weight: 1.0, daysAgo: 9, meta: { event: 'weekly-meetup' } },
    { memberId: 'bob', communityId, signalType: 'feedback', valueNumeric: 7, weight: 1.5, daysAgo: 4, meta: { rating: 7, comment: 'Good contribution' } },
    { memberId: 'bob', communityId, signalType: 'transaction', valueNumeric: 50, weight: 2.0, daysAgo: 6, meta: { type: 'task-completion', amount: 50 } },
    { memberId: 'bob', communityId, signalType: 'endorsement', valueNumeric: 8, weight: 2.5, daysAgo: 11, meta: { endorsedBy: 'alice', skill: 'communication' } },

    // Charlie - Moderate participation
    { memberId: 'charlie', communityId, signalType: 'attendance', valueNumeric: 7, weight: 1.0, daysAgo: 3, meta: { event: 'weekly-meetup' } },
    { memberId: 'charlie', communityId, signalType: 'feedback', valueNumeric: 6, weight: 1.5, daysAgo: 5, meta: { rating: 6, comment: 'Solid work' } },
    { memberId: 'charlie', communityId, signalType: 'transaction', valueNumeric: 30, weight: 2.0, daysAgo: 8, meta: { type: 'task-completion', amount: 30 } },

    // Diana - New but promising
    { memberId: 'diana', communityId, signalType: 'attendance', valueNumeric: 9, weight: 1.0, daysAgo: 1, meta: { event: 'weekly-meetup' } },
    { memberId: 'diana', communityId, signalType: 'feedback', valueNumeric: 8, weight: 1.5, daysAgo: 2, meta: { rating: 8, comment: 'Great start' } },
    { memberId: 'diana', communityId, signalType: 'endorsement', valueNumeric: 9, weight: 2.5, daysAgo: 3, meta: { endorsedBy: 'alice', skill: 'creativity' } },

    // Eve - Minimal participation
    { memberId: 'eve', communityId, signalType: 'attendance', valueNumeric: 5, weight: 1.0, daysAgo: 14, meta: { event: 'weekly-meetup' } },
    { memberId: 'eve', communityId, signalType: 'other', valueNumeric: 3, weight: 0.5, daysAgo: 20, meta: { type: 'profile-completion' } },
  ];

  // Insert signals
  console.log('📊 Creating reputation signals...');
  for (const signal of signals) {
    const timestamp = new Date();
    timestamp.setDate(timestamp.getDate() - signal.daysAgo);

    await prisma.reputationSignal.create({
      data: {
        memberId: signal.memberId,
        communityId: signal.communityId,
        signalType: signal.signalType,
        valueNumeric: signal.valueNumeric,
        weight: signal.weight,
        timestamp,
        metaJson: signal.meta || {},
      },
    });
  }

  console.log(`✅ Created ${signals.length} reputation signals`);

  // Compute scores for all members
  console.log('🔢 Computing reputation scores...');

  // Import scoring service
  const { ScoringService } = await import('../src/services/scoring');
  const scoringService = new ScoringService();

  for (const memberId of members) {
    const score = await scoringService.computeMemberScore(memberId, communityId);
    if (score) {
      console.log(`   ${memberId}: ${score.scoreNumeric.toFixed(2)} (${score.breakdown.totalSignals} signals)`);
    }
  }

  console.log('\n🎉 Seeding completed!');
  console.log('\nExample queries:');
  console.log(`  GET /api/members/alice/score?communityId=${communityId}`);
  console.log(`  GET /api/top?communityId=${communityId}&limit=5`);
  console.log(`  GET /api/signals?communityId=${communityId}`);
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
