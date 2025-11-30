Below is a **complete, production-grade PRD** including the new requirements:

* Multi-channel session continuity
* Redis short-term memory
* Qdrant long-term memory
* Probabilistic identity linking
* Multi-vector memory (intent / frustration / product)
* KV cache + vector search
* Full architecture, flows, DB schemas, limits, SLAs, cost considerations

---

# 📘 **PRD — Unified Multi-Channel AI Memory System**

**Version:** 1.4
**Owner:** Aryan
**Status:** Draft → Ready for Engineering

---

# 1. **Problem Statement**

Call centers, support agents, and AI assistants face fragmentation:
Users contact via **multiple channels** (Website → WhatsApp → X/Twitter → Email → Phone), and each channel carries **different identifiers**.

This causes:

* No continuity in conversations
* Repetitive user frustration
* High handle time for agents
* AI hallucinations due to missing context
* No unified memory

We need a system that stores context **across channels**, links sessions **probabilistically**, and provides the AI with **the right memory instantly**.

---

# 2. **Goal**

Build an AI-first memory engine with:

### ✔️ Short-term working memory

Stored in Redis KV + Redis Vector Search (24–48 hr TTL)

### ✔️ Long-term episodic memory

Stored in Qdrant (months/years retention)

### ✔️ Identity Linking Layer

Automatically connects the same user across channels using:

* Vector similarity
* Metadata
* Behavioral patterns
* Natural language identifiers (order IDs, email mentions)

### ✔️ Multi-vector memory

Each interaction is stored as:

* Intent vector
* Frustration/tone vector
* Product/domain vector
* Conversation summary
* Metadata

---

# 3. **Non-Goals**

* No requirement for absolute identity accuracy (probabilistic OK)
* No single source of truth user ID (unless authenticated)
* No attempt to decode PII or store unsafe identifiers

---

# 4. **Key Use Cases**

### 4.1 Support AI

AI continues context across platforms seamlessly.

### 4.2 Call Center Rep

Agent sees unified summary across all channels instantly.

### 4.3 Upsell / Retention AI

Uses long-term memory to personalize recommendations.

### 4.4 Fraud Detection

If multiple channels show conflicting identity signals, flag.

---

# 5. **Functional Requirements**

## 5.1 Data Flow Overview

### Incoming message →

1. **Session Envelope Builder**
2. **Embedding Generator (Intent, Emotion, Product)**
3. **Short-term Redis Search**
4. **Long-term Qdrant Search**
5. **Probabilistic Identity Linking**
6. **Store memory in Redis + Qdrant**
7. **Generate reply using relevant memory**

---

# 6. **System Architecture**

```
                ┌────────────────────────┐
                │ Incoming Messages       │
                │ (Web, WhatsApp, X, etc)│
                └───────────┬────────────┘
                            │
                      ┌─────▼───────┐
                      │ Session Env  │
                      └─────┬────────┘
                            │
                 ┌──────────▼──────────┐
                 │ Embedding Pipeline  │
                 │ intent/emotion/etc  │
                 └──────────┬──────────┘
                            │
       ┌────────────────────┼───────────────────────┐
       │                    │                       │
 ┌─────▼─────┐       ┌──────▼──────┐         ┌──────▼────────┐
 │Redis KV   │       │Redis Vector  │         │Qdrant Vector  │
 │(short mem)│       │(fast recall) │         │(long memory)  │
 └─────┬─────┘       └──────┬──────┘         └──────┬────────┘
       │                    │                       │
       └───────────┬────────┴─────────────┬────────┘
                   │                      │
                ┌──▼──────────────────────▼───┐
                │ Probabilistic Identity Link │
                └───────────┬─────────────────┘
                            │
                 ┌──────────▼──────────┐
                 │  Unified User ID     │
                 │ (pseudo ID mapping)  │
                 └──────────────────────┘
```

---

# 7. **Data Models**

## 7.1 Redis KV Cache (short-term)

**Key format:**

```
session:{channel}:{channel_user_id}
```

**Value:**

```json
{
  "messages": [
    {
      "ts": 1735648392,
      "role": "user",
      "text": "Order AB123 delayed?",
      "summary": "user asking about order AB123 delay"
    }
  ],
  "intent_vector": [ ... 1536 dims ... ],
  "frustration_level": 0.82
}
```

TTL: **48 hours**

---

## 7.2 Redis Vector Store

Index: `idx:redis_vectors`

Vectors stored per-message:

* intent_vector
* tone_vector
* product_vector

Schema:

```json
{
  "session_id": "...",
  "pseudo_user_id": "F29219AB-D41F",
  "channel": "web",
  "intent_vector": [...],
  "frustration_vector": [...],
  "product_vector": [...],
  "timestamp": ...
}
```

Retention: **short-term (same TTL)**

---

## 7.3 Qdrant (Long-Memory)

Collection: `long_memory`

Stored items:

```json
{
  "pseudo_user_id": "F29219AB-D41F",
  "summary": "User repeatedly frustrated about late deliveries",
  "intent_vector": [...],
  "tone_vector": [...],
  "product_vector": [...],
  "entities": ["AB123", "delivery"],
  "last_seen": 1735648392
}
```

Retention: **months/years**

---

## 7.4 Identity Map (MongoDB)

Collection: `user_identity_map`

```json
{
  "pseudo_user_id": "F29219AB-D41F",
  "linked_sessions": [
    {
      "channel": "whatsapp",
      "channel_user_id": "9198XXXX",
      "confidence": 0.92
    },
    {
      "channel": "web",
      "channel_user_id": "a83d-session-cookie",
      "confidence": 0.84
    }
  ],
  "updated_at": 1735648392
}
```

---

# 8. Identity Linking Algorithm

### Input:

* incoming embedding vectors
* metadata
* historical vectors

### Compute scores:

```
vector_similarity = cosine(intents)
metadata_similarity = IP/geo/lang match
behavior_similarity = writing style + pace
identifier_overlap = “AB123” / phone / email
```

### Match score:

```
match_score =
  0.35 * vector_similarity +
  0.25 * metadata_similarity +
  0.20 * behavior_similarity +
  0.20 * identifier_overlap
```

### Action:

* If score > **0.82** → link to existing pseudo-ID
* Else → create new pseudo-ID

---

# 9. Memory Retrieval Strategy

When generating a response:

### 1. Query Redis KV → Get short context

### 2. Query Redis Vector → Last 10 relevant vectors

### 3. Query Qdrant → 10 long-term memories

### 4. Summarize and send to LLM as memory block

---

# 10. Performance Requirements

| Component               | SLA      |
| ----------------------- | -------- |
| Redis KV write          | < 5 ms   |
| Redis Vector search     | < 15 ms  |
| Qdrant search           | < 60 ms  |
| Linking algorithm       | < 10 ms  |
| Total memory retrieval  | < 120 ms |
| Memory injection to LLM | < 200 ms |

---

# 11. Cost Constraints

* Redis: small footprint, under 2–5GB typical
* Qdrant: 1–20GB depending on traffic
* Embeddings: OpenAI cheaper embedding models
* Compute: minimal, can run linking + vectorization in one microservice

---

# 12. Security Requirements

* All identifiers hashed before storage
* No raw emails, phone numbers stored
* Pseudo-user-ID is non-reversible
* Encryption at rest + TLS in transit

---

# 13. Open Questions (for MVP)

* Do we refresh long-term memory periodically with consolidation?
* Should frustration level be per-message or rolling average?
* Should intent classes be stored explicitly (e.g., refund / replace / complaint)?

---

# 14. Implementation Plan

## Phase 1 — Core Memory (Redis + Qdrant)

* Session Envelope
* Multi-vector embeddings
* Redis KV + vector
* Qdrant collection
* LLM memory injection

## Phase 2 — Identity Linker

* Matching algorithm
* Confidence thresholds
* Mongo mapping

## Phase 3 — Multi-channel SDK

Adapters for:

* Web
* WhatsApp
* X/Twitter
* Email
* Call center infrastructure

## Phase 4 — Admin Dashboard

* Memory viewer
* Identity map
* Confidence scores
* Manual overrides

---
