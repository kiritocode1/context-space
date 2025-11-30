# Multi-Channel AI Memory System

Unified multi-channel AI memory system with Redis short-term memory, Qdrant long-term memory, probabilistic identity linking, and multi-vector embeddings.

## Architecture

- **Short-term Memory**: Redis KV + Vector Search (48hr TTL)
- **Long-term Memory**: Qdrant (persistent)
- **Identity Mapping**: MongoDB (Phase 2)
- **Embeddings**: OpenAI text-embedding-3-large (1536 dimensions)

## Prerequisites

- Node.js 18+
- pnpm
- Docker & Docker Compose
- OpenAI API key

## Setup

1. **Install dependencies:**
```bash
pnpm install
```

2. **Start services with Docker Compose:**
```bash
docker-compose up -d
```

This starts:
- Redis (port 6379) with Redis Stack (vector search enabled)
- Qdrant (ports 6333, 6334)
- MongoDB (port 27017)

3. **Configure environment:**
```bash
cp .env.example .env
```

Edit `.env` and add your OpenAI API key:
```
OPENAI_API_KEY=your_key_here
```

4. **Initialize Qdrant collection:**
The collection will be auto-created on first API call, or you can run:
```bash
pnpm dev
```

5. **Start development server:**
```bash
pnpm dev
```

## API Endpoints

### POST `/api/memory/store`
Store memory for a session.

**Request:**
```json
{
  "channel": "web",
  "channel_user_id": "a83d-session-cookie",
  "message": {
    "role": "user",
    "text": "Order AB123 delayed?",
    "summary": "user asking about order AB123 delay"
  },
  "metadata": {
    "ip": "192.168.1.1",
    "geo": "US",
    "lang": "en"
  }
}
```

**Response:**
```json
{
  "success": true,
  "session_id": "session:web:hashed_id",
  "pseudo_user_id": "F29219AB-D41F",
  "stored_at": 1735648392
}
```

### POST `/api/memory/retrieve`
Retrieve unified memory for a session.

**Request:**
```json
{
  "session_id": "session:web:hashed_id",
  "query_text": "Order status"
}
```

**Response:**
```json
{
  "memory_block": "Previous context: User asked about order AB123...",
  "short_term": {...},
  "long_term": [...],
  "retrieved_at": 1735648392
}
```

### GET `/api/health`
Health check for all services.

## Data Flow

1. Session Envelope Builder - Normalize channel, user ID, metadata
2. Embedding Generator - Generate intent, emotion, product vectors
3. Short-term Redis Search - Query existing Redis KV + Vector
4. Long-term Qdrant Search - Query existing long-term memories
5. Probabilistic Identity Linking - Match to existing pseudo_user_id or create new
6. Store memory in Redis + Qdrant - Write new memory
7. Generate reply using relevant memory - Inject memory into LLM context

## Performance SLAs

- Redis KV write: < 5ms
- Redis Vector search: < 15ms
- Qdrant search: < 60ms
- Linking algorithm: < 10ms
- Total memory retrieval: < 120ms
- Memory injection to LLM: < 200ms

## Security

- All identifiers are hashed (SHA-256) before storage
- No raw emails or phone numbers stored
- Pseudo-user-ID is non-reversible
- Encryption at rest + TLS in transit

## Project Structure

```
lib/
  types/          # TypeScript types and JSON schemas
  db/             # Database clients (Redis, Qdrant, MongoDB)
  services/       # Business logic services
  utils/          # Utilities (hashing, logging, errors)
  config/         # Configuration (env validation)
app/
  api/            # Next.js API routes
```

## Development

```bash
# Run dev server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start
```

## Notes

- Phase 1 (Core Memory) is implemented
- Phase 2 (Identity Linker) is planned but not yet implemented
- Phase 3 (Multi-channel SDK) is planned
- Phase 4 (Admin Dashboard) is planned
