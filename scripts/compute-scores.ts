import { PrismaClient } from '@prisma/client';
import { ScoringService } from '../src/services/scoring';

const prisma = new PrismaClient();
const scoringService = new ScoringService();

async function main() {
  const args = process.argv.slice(2);
  const communityId = args[0];

  if (!communityId) {
    console.error('Usage: npm run compute-scores <communityId>');
    process.exit(1);
  }

  console.log(`🔢 Computing reputation scores for community: ${communityId}\n`);

  try {
    const scores = await scoringService.computeCommunityScores(communityId);

    if (scores.length === 0) {
      console.log('No members found with signals in this community.');
      return;
    }

    console.log(`✅ Computed ${scores.length} scores:\n`);

    // Sort by score descending
    scores.sort((a, b) => b.scoreNumeric - a.scoreNumeric);

    scores.forEach((score, index) => {
      console.log(`${index + 1}. ${score.memberId}`);
      console.log(`   Score: ${score.scoreNumeric.toFixed(2)}`);
      console.log(`   Signals: ${score.breakdown.totalSignals}`);
      console.log(`   Types: ${JSON.stringify(score.breakdown.signalsByType)}`);
      console.log(`   Last Computed: ${score.lastComputedAt}`);
      console.log('');
    });
  } catch (error) {
    console.error('❌ Error computing scores:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
