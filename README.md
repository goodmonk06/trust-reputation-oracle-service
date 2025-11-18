# Trust & Reputation Oracle Service

A transparent, extensible reputation scoring system that aggregates behavioral signals (attendance, feedback, transactions, endorsements) and computes trust scores for community members.

## Features

- **Signal Ingestion**: Collect diverse reputation signals from multiple sources
- **Weighted Scoring**: Transparent, configurable scoring with signal-type weights
- **Real-time Updates**: Scores automatically recomputed on signal ingestion
- **Leaderboard API**: Query top-ranked members across communities
- **Score Breakdown**: Full transparency into how scores are calculated
- **Multi-Community**: Support for multiple communities with isolated scoring

## Tech Stack

- **Backend**: Node.js + TypeScript + Fastify
- **Database**: PostgreSQL + Prisma ORM
- **Testing**: Vitest
- **Infrastructure**: Docker Compose

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose (for local PostgreSQL)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd trust-reputation-oracle-service

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start PostgreSQL
npm run docker:up

# Run database migrations
npm run prisma:migrate

# Seed database with example data
npm run prisma:seed

# Start development server
npm run dev
```

The server will start on `http://localhost:3000`.

## API Documentation

### Health Check

```http
GET /health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-11-18T12:00:00.000Z",
  "service": "trust-reputation-oracle"
}
```

---

### Ingest Signal

Create a new reputation signal for a member.

```http
POST /api/signals/ingest
Content-Type: application/json

{
  "memberId": "alice",
  "communityId": "community-alpha",
  "signalType": "attendance",
  "valueNumeric": 10,
  "weight": 1.0,
  "timestamp": "2025-11-18T10:00:00Z",
  "metaJson": {
    "event": "weekly-meetup",
    "notes": "Presented project demo"
  }
}
```

**Signal Types:**
- `attendance` - Event/meeting participation
- `feedback` - Peer reviews and ratings
- `transaction` - Completed tasks/contributions
- `endorsement` - Skill endorsements
- `other` - Custom signals

**Response:**
```json
{
  "success": true,
  "signal": {
    "id": "clx123...",
    "memberId": "alice",
    "communityId": "community-alpha",
    "signalType": "attendance",
    "valueNumeric": 10,
    "weight": 1.0,
    "timestamp": "2025-11-18T10:00:00.000Z"
  },
  "updatedScore": {
    "memberId": "alice",
    "communityId": "community-alpha",
    "scoreNumeric": 42.5,
    "lastComputedAt": "2025-11-18T12:00:00.000Z",
    "breakdown": {
      "totalSignals": 15,
      "signalsByType": {
        "attendance": 5,
        "feedback": 3,
        "endorsement": 4,
        "transaction": 3
      },
      "weightedSum": 850.0,
      "averageValue": 8.5,
      "lastSignalTimestamp": "2025-11-18T10:00:00.000Z"
    }
  }
}
```

---

### Get Member Score

Retrieve the reputation score for a specific member.

```http
GET /api/members/:memberId/score?communityId=community-alpha&recompute=false
```

**Query Parameters:**
- `communityId` (required) - The community ID
- `recompute` (optional) - Set to `true` to force score recomputation

**Response:**
```json
{
  "success": true,
  "score": {
    "memberId": "alice",
    "communityId": "community-alpha",
    "scoreNumeric": 42.5,
    "lastComputedAt": "2025-11-18T12:00:00.000Z",
    "breakdown": {
      "totalSignals": 15,
      "signalsByType": {
        "attendance": 5,
        "feedback": 3,
        "endorsement": 4,
        "transaction": 3
      },
      "weightedSum": 850.0,
      "averageValue": 8.5,
      "lastSignalTimestamp": "2025-11-18T10:00:00.000Z"
    }
  }
}
```

---

### Get Top Scores (Leaderboard)

Retrieve the highest-scoring members.

```http
GET /api/top?communityId=community-alpha&limit=10
```

**Query Parameters:**
- `communityId` (optional) - Filter by community
- `limit` (optional) - Number of results (1-100, default: 10)

**Response:**
```json
{
  "success": true,
  "count": 5,
  "scores": [
    {
      "memberId": "alice",
      "communityId": "community-alpha",
      "scoreNumeric": 42.5,
      "lastComputedAt": "2025-11-18T12:00:00.000Z",
      "breakdown": { ... }
    },
    {
      "memberId": "bob",
      "communityId": "community-alpha",
      "scoreNumeric": 35.2,
      "lastComputedAt": "2025-11-18T12:00:00.000Z",
      "breakdown": { ... }
    }
  ]
}
```

---

### Get Signals

Query reputation signals with filters.

```http
GET /api/signals?communityId=community-alpha&memberId=alice&limit=50
```

**Query Parameters:**
- `communityId` (optional) - Filter by community
- `memberId` (optional) - Filter by member
- `signalType` (optional) - Filter by signal type
- `limit` (optional) - Number of results (default: 100)

**Response:**
```json
{
  "success": true,
  "count": 15,
  "signals": [
    {
      "id": "clx123...",
      "memberId": "alice",
      "communityId": "community-alpha",
      "signalType": "attendance",
      "valueNumeric": 10,
      "weight": 1.0,
      "timestamp": "2025-11-18T10:00:00.000Z",
      "metaJson": {
        "event": "weekly-meetup"
      }
    }
  ]
}
```

---

### Compute Scores

Manually trigger score computation for a member or community.

```http
POST /api/scores/compute
Content-Type: application/json

{
  "communityId": "community-alpha",
  "memberId": "alice"
}
```

**Request Body:**
- `communityId` (required if no memberId) - Compute all members in community
- `memberId` (optional) - Compute specific member only

**Response:**
```json
{
  "success": true,
  "message": "Score computed for member",
  "score": { ... }
}
```

## Scoring Approach

### Formula

The reputation score uses a **weighted aggregation** approach:

```
Score = Σ(signal.valueNumeric × signal.weight × typeWeight) / Σ(effectiveWeights)
```

Where:
- `signal.valueNumeric` - The signal value (e.g., 1-10 rating, attendance count)
- `signal.weight` - Per-signal weight (default: 1.0)
- `typeWeight` - Signal type weight from scoring profile

### Default Signal Type Weights

| Signal Type   | Weight | Rationale                                    |
|---------------|--------|----------------------------------------------|
| `attendance`  | 1.0    | Base participation indicator                 |
| `feedback`    | 1.5    | Peer-validated quality signal                |
| `transaction` | 2.0    | Completed contributions with tangible value  |
| `endorsement` | 2.5    | High-trust peer endorsements                 |
| `other`       | 0.5    | Low-weight miscellaneous signals             |

### Transparency

Every score includes a `breakdown` object with:
- **totalSignals**: Total number of signals
- **signalsByType**: Count per signal type
- **weightedSum**: Sum of weighted values
- **averageValue**: Mean signal value
- **lastSignalTimestamp**: Most recent signal

This ensures full transparency into how scores are calculated and allows for easy auditing.

### Extensibility

The scoring system is designed for easy customization:

1. **Custom Scoring Profiles**: Define new profiles with different weights in `src/types/index.ts`
2. **Time Decay**: Add `decayFactor` to profiles to prioritize recent signals
3. **Thresholds**: Set `minSignalsRequired` to require minimum activity
4. **New Signal Types**: Extend the `SignalType` enum in `prisma/schema.prisma`

## Development

### Available Scripts

```bash
# Development
npm run dev              # Start dev server with hot reload
npm run build            # Build for production
npm start                # Run production build

# Database
npm run docker:up        # Start PostgreSQL container
npm run docker:down      # Stop PostgreSQL container
npm run prisma:migrate   # Run database migrations
npm run prisma:studio    # Open Prisma Studio (DB GUI)
npm run prisma:seed      # Seed database with example data
npm run db:reset         # Reset database (WARNING: deletes all data)

# Scoring
npm run compute-scores community-alpha  # Compute scores for a community

# Testing
npm test                 # Run tests
npm run test:coverage    # Run tests with coverage

# Code Quality
npm run lint             # Lint code
npm run format           # Format code with Prettier
```

### Project Structure

```
trust-reputation-oracle-service/
├── prisma/
│   ├── schema.prisma        # Database schema
│   └── seed.ts              # Seed script
├── scripts/
│   └── compute-scores.ts    # Manual score computation
├── src/
│   ├── config/
│   │   └── index.ts         # Configuration
│   ├── routes/
│   │   ├── signals.ts       # Signal ingestion endpoints
│   │   └── scores.ts        # Score query endpoints
│   ├── services/
│   │   ├── prisma.ts        # Prisma client
│   │   └── scoring.ts       # Scoring logic
│   ├── types/
│   │   └── index.ts         # Type definitions
│   └── index.ts             # Server entry point
├── tests/
│   └── scoring.test.ts      # Scoring logic tests
├── docker-compose.yml       # PostgreSQL container
├── package.json
├── tsconfig.json
└── README.md
```

### Database Schema

```prisma
model ReputationSignal {
  id            String     @id @default(cuid())
  memberId      String
  communityId   String
  signalType    SignalType
  valueNumeric  Float
  weight        Float      @default(1.0)
  timestamp     DateTime   @default(now())
  metaJson      Json?
  createdAt     DateTime   @default(now())
}

model ReputationScore {
  id             String   @id @default(cuid())
  memberId       String
  communityId    String
  scoreNumeric   Float
  lastComputedAt DateTime @default(now())
  breakdownJson  Json?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  @@unique([memberId, communityId])
}
```

## Testing

The service includes unit tests for the scoring logic:

```bash
npm test
```

Tests cover:
- Signal type weight calculations
- Weighted score computation
- Edge cases (no signals, single signal)
- Custom signal weights

## Production Deployment

### Environment Variables

```bash
DATABASE_URL=postgresql://user:password@host:5432/reputation_db
PORT=3000
HOST=0.0.0.0
NODE_ENV=production
CORS_ORIGIN=https://yourdomain.com
```

### Docker Deployment

```bash
# Build
docker build -t reputation-oracle .

# Run
docker run -p 3000:3000 \
  -e DATABASE_URL=postgresql://... \
  reputation-oracle
```

### Considerations

- **Database Scaling**: Use PostgreSQL replicas for read-heavy workloads
- **Score Caching**: Scores are cached; use `recompute=true` for real-time updates
- **Rate Limiting**: Add rate limiting for public-facing endpoints
- **Authentication**: Integrate with your auth system to secure endpoints
- **Monitoring**: Add APM tools (DataDog, New Relic) for observability

## Use Cases

### Inner-Circle Gateway Integration

```typescript
// Check member's reputation before granting access
const response = await fetch(
  `${ORACLE_URL}/api/members/${memberId}/score?communityId=${communityId}`
);
const { score } = await response.json();

if (score.scoreNumeric >= REPUTATION_THRESHOLD) {
  grantAccess();
}
```

### Marketplace Trust Scores

```typescript
// Display seller reputation in marketplace
const { scores } = await fetch(
  `${ORACLE_URL}/api/top?communityId=marketplace&limit=100`
).then(r => r.json());

// Show trust badges based on score
scores.forEach(seller => {
  if (seller.scoreNumeric >= 80) {
    displayBadge('trusted-seller');
  }
});
```

### Event Attendance Tracking

```typescript
// Record attendance signal
await fetch(`${ORACLE_URL}/api/signals/ingest`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    memberId: userId,
    communityId: eventCommunityId,
    signalType: 'attendance',
    valueNumeric: 10,
    weight: 1.0,
    metaJson: { eventId, eventName }
  })
});
```

## Roadmap

- [ ] Time-decay scoring (prioritize recent signals)
- [ ] Negative signals (penalties for bad behavior)
- [ ] Batch signal ingestion API
- [ ] Webhook notifications on score changes
- [ ] GraphQL API
- [ ] Admin dashboard UI
- [ ] Export scores to CSV/JSON
- [ ] Multi-profile scoring (A/B test different formulas)

## License

MIT

## Contributing

Contributions welcome! Please open an issue or PR.

---

**Built with ❤️ for transparent, community-driven reputation systems**
