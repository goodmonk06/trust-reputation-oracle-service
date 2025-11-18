# Phase 3 Overview: Trust & Reputation Oracle Service

## Purpose Statement

The Trust & Reputation Oracle Service is a **foundational reputation infrastructure** for AI-driven community and civilization operating systems. It provides:

1. **Transparent, auditable trust scoring** - Aggregates behavioral signals (participation, contributions, endorsements, transactions) into quantifiable reputation scores
2. **Multi-dimensional reputation tracking** - Supports different communities, roles, and contexts with isolated scoring
3. **Extensible signal ingestion** - Plugin-based architecture for integrating diverse reputation signals from external systems
4. **Integration-ready APIs** - RESTful endpoints that enable other services (marketplace, governance, access control) to leverage reputation data

This service solves the problem of **distributed trust** in digital communities where traditional centralized authority doesn't exist. It enables reputation-based decision making, progressive trust models, and incentive alignment.

## Current Features (Post Phase 2)

### Infrastructure
- ✅ Fastify + TypeScript backend with strict typing
- ✅ PostgreSQL database with Prisma ORM
- ✅ Redis integration for caching/rate limiting
- ✅ Docker & docker-compose for local development
- ✅ Centralized error handling and logging
- ✅ Metrics collection infrastructure

### Core Domain
- ✅ **ReputationSignal** - Individual behavioral signals with types (attendance, feedback, transaction, endorsement, other)
- ✅ **ReputationScore** - Computed scores with transparent breakdowns
- ✅ Weighted scoring algorithm with configurable signal type weights
- ✅ Multi-community support

### API Endpoints
- ✅ `POST /api/signals/ingest` - Ingest reputation signals
- ✅ `GET /api/members/:id/score` - Retrieve member scores
- ✅ `GET /api/top` - Leaderboard queries
- ✅ `GET /api/signals` - Query signals with filters
- ✅ `POST /api/scores/compute` - Manual score computation
- ✅ `GET /health` - Health check
- ✅ `GET /metrics` - System metrics

### Testing & DX
- ✅ Vitest test framework
- ✅ Seed data with example members
- ✅ npm scripts for development workflow

## Current Limitations

- **Limited domain richness** - Only signals and scores, no member/community/badge entities
- **Single scoring profile** - No support for different scoring strategies per community
- **No historical tracking** - Score changes aren't versioned over time
- **No achievement/badge system** - Can't reward milestones automatically
- **No policy engine** - Signal weights hardcoded, not configurable per community
- **Limited extensibility** - No formal adapter pattern for external integrations
- **Basic validation** - Input validation exists but could be more comprehensive
- **Minimal test coverage** - Only unit tests for scoring logic
- **No CLI tooling** - No administrative utilities

## Phase 3 Plan

### 1. Domain Model Expansion

#### New Entities
- **Member** - First-class member entity with profile, status, roles
- **Community** - Community configuration with policies and settings
- **Badge** - Achievement badges that can be earned
- **BadgeAward** - Tracking when members earn badges
- **ReputationPolicy** - Per-community scoring configuration
- **ScoreHistory** - Time-series tracking of score changes
- **ReputationThreshold** - Define score tiers (e.g., Trusted, Verified, Expert)
- **MemberRole** - Role-based reputation tracking

#### Enhanced Existing Entities
- Add `status` enum to ReputationScore (active, suspended, archived)
- Add `tags` and `metadata` JSON fields for flexible extensions
- Add audit timestamps (createdAt, updatedAt) consistently

### 2. Multiple Vertical Slices

#### Slice 1: Member Management
- Create member with profile
- List members with filtering
- Get member detail (including all scores, badges, history)
- Update member profile
- Deactivate/reactivate member

#### Slice 2: Community Management
- Create community with custom policies
- List communities
- Get community detail (leaderboard, stats, members)
- Update community policies
- Set reputation thresholds for access levels

#### Slice 3: Badge & Achievement System
- Define badges with criteria
- Auto-award badges based on signals/scores
- Manual badge awards
- Badge leaderboard
- Badge withdrawal/revocation

#### Slice 4: Reputation Policy Engine
- Create custom scoring profiles per community
- Override signal type weights
- Set decay factors for temporal scoring
- Define minimum signal thresholds
- A/B test different scoring formulas

### 3. Extensibility & Integration

#### Adapter Interfaces
- `INotificationAdapter` - Send notifications on badge awards, threshold crossings
- `IExternalProfileAdapter` - Sync member profiles from external systems (Auth0, Firebase, etc.)
- `IScoringPlugin` - Custom scoring algorithms (e.g., time-decay, graph-based trust)
- `ISignalSourceAdapter` - Ingest signals from external platforms (Discord, GitHub, etc.)

#### Event System
- Domain events: `MemberCreated`, `ScoreUpdated`, `BadgeAwarded`, `ThresholdCrossed`
- Event handlers for side effects (notifications, webhooks, analytics)
- Event sourcing foundation for auditability

#### Plugin Registry
- In-memory plugin registration
- Lifecycle hooks (onSignalIngested, onScoreComputed, onBadgeAwarded)
- Type-safe plugin interface

### 4. DX Enhancements

- **CLI tool** (`npm run cli`) for:
  - Seeding specific scenarios
  - Recomputing all scores
  - Awarding badges in bulk
  - Exporting reputation data
  - Generating reports

- **Additional scripts**:
  - `typecheck` - TypeScript type checking
  - `db:studio` - Prisma Studio
  - `db:reset` - Full database reset
  - `docker:logs` - View container logs

### 5. Quality & Testing

- **Integration tests** - Full API flow tests
- **Test factories** - Easy creation of test data (members, communities, signals)
- **Scenario tests** - Multi-step business scenarios
- **Performance tests** - Leaderboard queries at scale
- **Validation improvements** - Comprehensive input validation with clear error messages

### 6. Rich Seed Data

- **5 communities** with different policies and cultures
- **30+ members** across different tiers (new, established, experts, influencers)
- **200+ signals** spanning all types
- **15+ badges** with varying difficulty
- **Multiple scoring policies** demonstrating different approaches
- **Realistic scenarios**: new member onboarding, veteran recognition, community leader paths

### 7. Documentation Expansion

- **Architecture doc** - System components, data flow, extension points
- **Integration recipes** - How to integrate with auth systems, marketplaces, governance tools
- **API reference** - Complete endpoint documentation
- **Domain concepts** - Glossary of reputation terms
- **Deployment guide** - Production deployment patterns
- **Use case examples** - Real-world applications

## Success Metrics

Phase 3 will be complete when:

1. ✅ 10+ entity types in the domain model
2. ✅ 4+ complete vertical slices working end-to-end
3. ✅ 20+ API endpoints covering all major use cases
4. ✅ Test coverage > 70% with meaningful tests
5. ✅ 5+ adapter interfaces with implementations
6. ✅ Comprehensive docs (>5 doc files)
7. ✅ CLI tool with 5+ commands
8. ✅ Seed data creates a compelling demo environment
9. ✅ Can integrate with external systems via adapters
10. ✅ Repository is 5-10x larger but internally consistent

## Integration Vision

This service is designed to be one organ in a larger ecosystem:

- **Auth Service** ← Provides member identity, syncs profiles
- **Marketplace** → Uses reputation for seller trust scores
- **Governance** → Uses reputation for voting weight
- **Access Control** → Uses reputation thresholds for permissions
- **Notification Hub** ← Sends alerts on reputation milestones
- **Analytics Service** → Consumes reputation events
- **AI Agent Platform** ← Uses reputation for agent credibility

## Timeline Estimate

- Domain expansion: Large effort (many entities, migrations)
- Vertical slices: Large effort (4 complete flows)
- Adapters & plugins: Medium effort (interfaces + stubs)
- CLI tool: Small effort (5-7 commands)
- Tests & factories: Medium effort (comprehensive coverage)
- Seed data: Medium effort (realistic scenarios)
- Documentation: Medium effort (6-8 doc files)

**Total: Comprehensive Phase 3 expansion making this a production-grade reputation service**
