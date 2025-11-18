import { PrismaClient, SignalType, BadgeType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting comprehensive database seed...\n');

  // Clear existing data
  console.log('🧹 Clearing existing data...');
  await prisma.badgeAward.deleteMany();
  await prisma.badge.deleteMany();
  await prisma.memberRole.deleteMany();
  await prisma.scoreHistory.deleteMany();
  await prisma.reputationThreshold.deleteMany();
  await prisma.reputationPolicy.deleteMany();
  await prisma.reputationScore.deleteMany();
  await prisma.reputationSignal.deleteMany();
  await prisma.member.deleteMany();
  await prisma.community.deleteMany();

  // ==============================
  // CREATE COMMUNITIES
  // ==============================
  console.log('\n🏘️  Creating communities...');

  const communities = await Promise.all([
    prisma.community.create({
      data: {
        slug: 'open-source',
        name: 'Open Source Contributors',
        description: 'Community for open source project contributors and maintainers',
        status: 'active',
        settings: { allowPublicView: true, requireApproval: false },
      },
    }),
    prisma.community.create({
      data: {
        slug: 'web3-builders',
        name: 'Web3 Builders',
        description: 'Decentralized tech enthusiasts and blockchain developers',
        status: 'active',
        settings: { allowPublicView: true, requireApproval: true },
      },
    }),
    prisma.community.create({
      data: {
        slug: 'ai-researchers',
        name: 'AI Researchers',
        description: 'Machine learning and AI research community',
        status: 'active',
        settings: { allowPublicView: false, requireApproval: true },
      },
    }),
    prisma.community.create({
      data: {
        slug: 'startup-founders',
        name: 'Startup Founders Network',
        description: 'Network of entrepreneurs building innovative companies',
        status: 'active',
      },
    }),
    prisma.community.create({
      data: {
        slug: 'design-collective',
        name: 'Design Collective',
        description: 'Product designers, UX researchers, and creative professionals',
        status: 'active',
      },
    }),
  ]);

  console.log(`✅ Created ${communities.length} communities`);

  // ==============================
  // CREATE REPUTATION POLICIES
  // ==============================
  console.log('\n📋 Creating reputation policies...');

  const policies = await Promise.all([
    // Open Source - values technical contributions highly
    prisma.reputationPolicy.create({
      data: {
        communityId: communities[0].id,
        name: 'Technical Excellence',
        description: 'Rewards code contributions and technical feedback',
        isActive: true,
        isDefault: true,
        weights: {
          contribution: 3.0,
          feedback: 2.0,
          endorsement: 2.5,
          attendance: 0.8,
          transaction: 1.5,
        },
        minSignals: 2,
      },
    }),
    // Web3 - balanced approach
    prisma.reputationPolicy.create({
      data: {
        communityId: communities[1].id,
        name: 'Balanced Contributor',
        description: 'Balanced weights across all signal types',
        isActive: true,
        isDefault: true,
        weights: {
          contribution: 2.0,
          feedback: 1.5,
          endorsement: 2.0,
          attendance: 1.0,
          transaction: 1.8,
        },
        minSignals: 1,
      },
    }),
  ]);

  console.log(`✅ Created ${policies.length} reputation policies`);

  // ==============================
  // CREATE REPUTATION THRESHOLDS
  // ==============================
  console.log('\n🎯 Creating reputation thresholds...');

  const thresholds = await Promise.all([
    // Open Source thresholds
    ...['Newcomer', 'Contributor', 'Trusted', 'Expert', 'Maintainer'].map((name, idx) => {
      const minScores = [0, 20, 50, 80, 100];
      const colors = ['gray', 'blue', 'green', 'purple', 'gold'];
      return prisma.reputationThreshold.create({
        data: {
          communityId: communities[0].id,
          name,
          minScore: minScores[idx],
          maxScore: idx < 4 ? minScores[idx + 1] : undefined,
          color: colors[idx],
          description: `${name} level member`,
          order: idx,
        },
      });
    }),
  ]);

  console.log(`✅ Created ${thresholds.length} reputation thresholds`);

  // ==============================
  // CREATE MEMBERS
  // ==============================
  console.log('\n👥 Creating members...');

  const memberProfiles = [
    { username: 'alice', displayName: 'Alice Johnson', bio: 'Senior software engineer, OSS enthusiast' },
    { username: 'bob', displayName: 'Bob Smith', bio: 'Full-stack developer and tech blogger' },
    { username: 'carol', displayName: 'Carol Williams', bio: 'Smart contract developer' },
    { username: 'david', displayName: 'David Brown', bio: 'Machine learning researcher' },
    { username: 'eve', displayName: 'Eve Davis', bio: 'Product designer and UX expert' },
    { username: 'frank', displayName: 'Frank Miller', bio: 'DevOps engineer' },
    { username: 'grace', displayName: 'Grace Lee', bio: 'Community manager and evangelist' },
    { username: 'henry', displayName: 'Henry Wilson', bio: 'Technical writer and educator' },
    { username: 'iris', displayName: 'Iris Martinez', bio: 'Security researcher' },
    { username: 'jack', displayName: 'Jack Anderson', bio: 'Startup founder and angel investor' },
    { username: 'kate', displayName: 'Kate Taylor', bio: 'AI/ML engineer' },
    { username: 'liam', displayName: 'Liam Thomas', bio: 'Blockchain architect' },
    { username: 'maya', displayName: 'Maya Jackson', bio: 'Frontend specialist' },
    { username: 'noah', displayName: 'Noah White', bio: 'Backend engineer' },
    { username: 'olivia', displayName: 'Olivia Harris', bio: 'Data scientist' },
  ];

  const members = await Promise.all(
    memberProfiles.map((profile) =>
      prisma.member.create({
        data: {
          username: profile.username,
          displayName: profile.displayName,
          bio: profile.bio,
          email: `${profile.username}@example.com`,
          status: 'active',
          avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.username}`,
        },
      })
    )
  );

  console.log(`✅ Created ${members.length} members`);

  // ==============================
  // CREATE BADGES
  // ==============================
  console.log('\n🏅 Creating badges...');

  const badgeData = [
    // Open Source badges
    { communityId: communities[0].id, slug: 'first-contribution', name: 'First Contribution', type: 'milestone' as BadgeType, minSignals: 1, autoAward: true },
    { communityId: communities[0].id, slug: 'active-contributor', name: 'Active Contributor', type: 'achievement' as BadgeType, minSignals: 10, autoAward: true },
    { communityId: communities[0].id, slug: 'code-reviewer', name: 'Code Reviewer', type: 'role' as BadgeType, minSignals: 20 },
    { communityId: communities[0].id, slug: 'top-contributor', name: 'Top Contributor', type: 'achievement' as BadgeType, minScore: 80 },
    // Web3 badges
    { communityId: communities[1].id, slug: 'web3-pioneer', name: 'Web3 Pioneer', type: 'milestone' as BadgeType, minSignals: 5, autoAward: true },
    { communityId: communities[1].id, slug: 'dao-participant', name: 'DAO Participant', type: 'role' as BadgeType, minSignals: 15 },
    { communityId: communities[1].id, slug: 'smart-contract-expert', name: 'Smart Contract Expert', type: 'achievement' as BadgeType, minScore: 70 },
    // AI Research badges
    { communityId: communities[2].id, slug: 'research-contributor', name: 'Research Contributor', type: 'achievement' as BadgeType, minSignals: 8 },
    { communityId: communities[2].id, slug: 'paper-author', name: 'Paper Author', type: 'special' as BadgeType },
    // Cross-community
    { communityId: communities[3].id, slug: 'startup-founder', name: 'Startup Founder', type: 'special' as BadgeType },
    { communityId: communities[4].id, slug: 'design-wizard', name: 'Design Wizard', type: 'achievement' as BadgeType, minScore: 60 },
  ];

  const badges = await Promise.all(
    badgeData.map((badge) =>
      prisma.badge.create({
        data: badge,
      })
    )
  );

  console.log(`✅ Created ${badges.length} badges`);

  // ==============================
  // CREATE SIGNALS
  // ==============================
  console.log('\n📊 Creating reputation signals...');

  const signalTypes: SignalType[] = ['contribution', 'feedback', 'endorsement', 'attendance', 'transaction'];
  let signalCount = 0;

  // Create signals for each member across communities
  for (let i = 0; i < members.length; i++) {
    const member = members[i];
    const numCommunities = Math.min(3, 1 + Math.floor(Math.random() * 3));
    const memberCommunities = communities.slice(0, numCommunities);

    for (const community of memberCommunities) {
      const numSignals = 5 + Math.floor(Math.random() * 15);

      for (let j = 0; j < numSignals; j++) {
        const daysAgo = Math.floor(Math.random() * 90);
        const signalType = signalTypes[Math.floor(Math.random() * signalTypes.length)];
        const value = 3 + Math.random() * 7; // 3-10 range

        await prisma.reputationSignal.create({
          data: {
            memberId: member.id,
            communityId: community.id,
            signalType,
            valueNumeric: value,
            weight: 1.0,
            timestamp: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
            sourceSystem: 'seed',
            metaJson: {
              scenario: 'comprehensive-seed',
              memberIndex: i,
              signalIndex: j,
            },
          },
        });

        signalCount++;
      }
    }
  }

  console.log(`✅ Created ${signalCount} reputation signals`);

  // ==============================
  // COMPUTE SCORES
  // ==============================
  console.log('\n🔢 Computing reputation scores...');

  const { ScoringService } = await import('../src/services/scoring');
  const scoringService = new ScoringService();

  let scoreCount = 0;
  for (const community of communities) {
    const scores = await scoringService.computeCommunityScores(community.id);
    scoreCount += scores.length;
  }

  console.log(`✅ Computed ${scoreCount} reputation scores`);

  // ==============================
  // AWARD BADGES
  // ==============================
  console.log('\n🎖️  Processing auto-awards...');

  const { badgeService } = await import('../src/domain/badge.service');
  let badgeAwardCount = 0;

  for (const member of members.slice(0, 10)) {
    for (const community of communities.slice(0, 3)) {
      const awards = await badgeService.processAutoAwards(member.id, community.id);
      badgeAwardCount += awards.length;
    }
  }

  console.log(`✅ Awarded ${badgeAwardCount} badges`);

  // ==============================
  // SUMMARY
  // ==============================
  console.log('\n');
  console.log('═'.repeat(60));
  console.log('🎉 SEED COMPLETED SUCCESSFULLY!');
  console.log('═'.repeat(60));
  console.log(`\n📊 Summary:`);
  console.log(`  • Communities: ${communities.length}`);
  console.log(`  • Members: ${members.length}`);
  console.log(`  • Signals: ${signalCount}`);
  console.log(`  • Scores: ${scoreCount}`);
  console.log(`  • Badges: ${badges.length}`);
  console.log(`  • Badge Awards: ${badgeAwardCount}`);
  console.log(`  • Policies: ${policies.length}`);
  console.log(`  • Thresholds: ${thresholds.length}`);

  console.log(`\n🔍 Try these commands:`);
  console.log(`  • npm run cli list-communities`);
  console.log(`  • npm run cli list-members`);
  console.log(`  • npm run cli leaderboard -c ${communities[0].id}`);
  console.log(`  • npm run cli member-stats -m ${members[0].id}`);
  console.log(`\n📝 API endpoints:`);
  console.log(`  • GET /api/communities`);
  console.log(`  • GET /api/members`);
  console.log(`  • GET /api/badges`);
  console.log(`  • GET /api/communities/${communities[0].id}/leaderboard\n`);
}

main()
  .catch((e) => {
    console.error('\n❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
