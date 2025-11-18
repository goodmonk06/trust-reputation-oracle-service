#!/usr/bin/env node

import { Command } from 'commander';
import { scoringService } from '../services/scoring';
import { memberService } from '../domain/member.service';
import { communityService } from '../domain/community.service';
import { badgeService } from '../domain/badge.service';
import { prisma } from '../services/prisma';
import { logger } from '../lib/logger';

const program = new Command();

program
  .name('reputation-cli')
  .description('CLI tool for Trust & Reputation Oracle Service')
  .version('1.0.0');

// ============================================================================
// SCORING COMMANDS
// ============================================================================

program
  .command('compute-scores')
  .description('Recompute reputation scores for a community')
  .requiredOption('-c, --community <id>', 'Community ID')
  .action(async (options) => {
    try {
      logger.info('Computing scores for community', { communityId: options.community });
      const scores = await scoringService.computeCommunityScores(options.community);
      console.log(`\n✅ Computed ${scores.length} scores successfully\n`);

      scores.slice(0, 10).forEach((score, index) => {
        console.log(
          `${index + 1}. ${score.memberId} - Score: ${score.scoreNumeric.toFixed(2)}`
        );
      });

      if (scores.length > 10) {
        console.log(`\n... and ${scores.length - 10} more`);
      }
    } catch (error) {
      console.error('❌ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    } finally {
      await prisma.$disconnect();
    }
  });

// ============================================================================
// MEMBER COMMANDS
// ============================================================================

program
  .command('list-members')
  .description('List all members')
  .option('-l, --limit <number>', 'Limit results', '50')
  .option('-s, --status <status>', 'Filter by status')
  .action(async (options) => {
    try {
      const result = await memberService.listMembers({
        limit: parseInt(options.limit, 10),
        status: options.status,
      });

      console.log(`\n📋 Found ${result.total} members\n`);

      result.members.forEach((member) => {
        console.log(
          `• ${member.username} (${member.displayName || 'No name'}) - ${member.status}`
        );
      });
    } catch (error) {
      console.error('❌ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    } finally {
      await prisma.$disconnect();
    }
  });

program
  .command('member-stats')
  .description('Get member statistics')
  .requiredOption('-m, --member <id>', 'Member ID')
  .action(async (options) => {
    try {
      const result = await memberService.getMemberStats(options.member);

      console.log(`\n📊 Stats for ${result.member.username}\n`);
      console.log(`Display Name: ${result.member.displayName || 'N/A'}`);
      console.log(`Status: ${result.member.status}`);
      console.log(`\nActivity:`);
      console.log(`  • Signals received: ${result.stats.signalsReceived}`);
      console.log(`  • Communities: ${result.stats.communitiesParticipated}`);
      console.log(`  • Badges earned: ${result.stats.badgesEarned}`);
      console.log(`  • Active roles: ${result.stats.activeRoles}\n`);
    } catch (error) {
      console.error('❌ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    } finally {
      await prisma.$disconnect();
    }
  });

// ============================================================================
// COMMUNITY COMMANDS
// ============================================================================

program
  .command('list-communities')
  .description('List all communities')
  .option('-l, --limit <number>', 'Limit results', '50')
  .action(async (options) => {
    try {
      const result = await communityService.listCommunities({
        limit: parseInt(options.limit, 10),
      });

      console.log(`\n🏘️  Found ${result.total} communities\n`);

      result.communities.forEach((community) => {
        console.log(`• ${community.name} (${community.slug}) - ${community.status}`);
      });
    } catch (error) {
      console.error('❌ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    } finally {
      await prisma.$disconnect();
    }
  });

program
  .command('community-stats')
  .description('Get community statistics')
  .requiredOption('-c, --community <id>', 'Community ID')
  .action(async (options) => {
    try {
      const stats = await communityService.getCommunityStats(options.community);

      console.log(`\n📊 Community Statistics\n`);
      console.log(`Members: ${stats.totalMembers}`);
      console.log(`Signals: ${stats.totalSignals}`);
      console.log(`Badges: ${stats.totalBadges}`);
      console.log(`Policies: ${stats.totalPolicies}`);
      console.log(`Average Score: ${stats.averageScore.toFixed(2)}\n`);
    } catch (error) {
      console.error('❌ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    } finally {
      await prisma.$disconnect();
    }
  });

program
  .command('leaderboard')
  .description('Show community leaderboard')
  .requiredOption('-c, --community <id>', 'Community ID')
  .option('-l, --limit <number>', 'Number of top members', '10')
  .action(async (options) => {
    try {
      const leaderboard = await communityService.getCommunityLeaderboard(
        options.community,
        parseInt(options.limit, 10)
      );

      console.log(`\n🏆 Top ${options.limit} Members\n`);

      leaderboard.forEach((entry) => {
        console.log(
          `${entry.rank}. ${entry.member.username} - ${entry.score.toFixed(2)} points`
        );
      });
      console.log('');
    } catch (error) {
      console.error('❌ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    } finally {
      await prisma.$disconnect();
    }
  });

// ============================================================================
// BADGE COMMANDS
// ============================================================================

program
  .command('list-badges')
  .description('List badges')
  .option('-c, --community <id>', 'Filter by community ID')
  .option('-l, --limit <number>', 'Limit results', '50')
  .action(async (options) => {
    try {
      const result = await badgeService.listBadges({
        communityId: options.community,
        limit: parseInt(options.limit, 10),
      });

      console.log(`\n🏅 Found ${result.total} badges\n`);

      result.badges.forEach((badge) => {
        console.log(
          `• ${badge.name} (${badge.slug}) - ${badge.type} - ${badge._count.awards} awards`
        );
      });
      console.log('');
    } catch (error) {
      console.error('❌ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    } finally {
      await prisma.$disconnect();
    }
  });

program
  .command('process-auto-awards')
  .description('Process auto-award badges for a member')
  .requiredOption('-m, --member <id>', 'Member ID')
  .requiredOption('-c, --community <id>', 'Community ID')
  .action(async (options) => {
    try {
      logger.info('Processing auto-awards', {
        memberId: options.member,
        communityId: options.community,
      });

      const awards = await badgeService.processAutoAwards(options.member, options.community);

      if (awards.length === 0) {
        console.log('\n ℹ️  No badges to award\n');
      } else {
        console.log(`\n✅ Awarded ${awards.length} badges:\n`);
        awards.forEach((award) => {
          console.log(`  • ${award.badge.name}`);
        });
        console.log('');
      }
    } catch (error) {
      console.error('❌ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    } finally {
      await prisma.$disconnect();
    }
  });

// ============================================================================
// DATABASE COMMANDS
// ============================================================================

program
  .command('db-status')
  .description('Check database connection and stats')
  .action(async () => {
    try {
      const [
        memberCount,
        communityCount,
        signalCount,
        scoreCount,
        badgeCount,
      ] = await Promise.all([
        prisma.member.count(),
        prisma.community.count(),
        prisma.reputationSignal.count(),
        prisma.reputationScore.count(),
        prisma.badge.count(),
      ]);

      console.log('\n✅ Database connected\n');
      console.log('📊 Database Statistics:\n');
      console.log(`  Members: ${memberCount}`);
      console.log(`  Communities: ${communityCount}`);
      console.log(`  Signals: ${signalCount}`);
      console.log(`  Scores: ${scoreCount}`);
      console.log(`  Badges: ${badgeCount}\n`);
    } catch (error) {
      console.error('❌ Database connection failed:', error instanceof Error ? error.message : error);
      process.exit(1);
    } finally {
      await prisma.$disconnect();
    }
  });

// Parse and execute
program.parse(process.argv);
