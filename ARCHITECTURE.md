# Teams AI Agent - Architecture & Design Guide

High-level architecture documentation including design decisions and patterns.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Microsoft Teams                           │
│                                                                   │
│  User: "@YourBotName what's the weather?"                       │
└────────────────────────┬────────────────────────────────────────┘
                         │ Teams Activity Event
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                     VERCEL (Serverless)                          │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  app/api/webhooks/teams/route.ts                        │   │
│  │  - Receives Teams activity                              │   │
│  │  - Routes to Chat SDK                                  │   │
│  └──────────────────┬───────────────────────────────────────┘   │
│                     │                                             │
│  ┌──────────────────▼───────────────────────────────────────┐   │
│  │  Chat SDK with Teams Adapter                            │   │
│  │  - Event routing                                         │   │
│  │  - Webhook verification                                 │   │
│  │  - Message formatting                                   │   │
│  └──────────────────┬───────────────────────────────────────┘   │
│                     │                                             │
│  ┌──────────────────▼───────────────────────────────────────┐   │
│  │  lib/bot/handlers/mention.ts                            │   │
│  │  - Lock acquisition                                      │   │
│  │  - Thread subscription                                   │   │
│  │  - Message validation                                    │   │
│  └──────────────────┬───────────────────────────────────────┘   │
│                     │                                             │
│  ┌──────────────────▼───────────────────────────────────────┐   │
│  │  lib/bot/handlers/ai-response.ts                        │   │
│  │  - OpenAI GPT-4 call                                     │   │
│  │  - Response streaming                                    │   │
│  └──────────────────┬───────────────────────────────────────┘   │
│                     │                                             │
│  ┌──────────────────▼───────────────────────────────────────┐   │
│  │  Core Utilities                                          │   │
│  │  ├─ Logging & Monitoring                                │   │
│  │  ├─ Error Handling & Recovery                           │   │
│  │  └─ Type Safety (TypeScript)                            │   │
│  └──────────────────┬───────────────────────────────────────┘   │
│                     │                                             │
└─────────────────────┼─────────────────────────────────────────┘
                      │
           ┌──────────┴──────────┐
           │                     │
           ▼                     ▼
      ┌─────────────┐   ┌──────────────────┐
      │  SUPABASE   │   │  OPENAI API      │
      │ PostgreSQL  │   │  (GPT-4)         │
      │             │   │                  │
      │ - Convs     │   │ - Text gen       │
      │ - Subs      │   │ - Streaming      │
      │ - Locks     │   │                  │
      │ - Cache     │   │                  │
      └─────────────┘   └──────────────────┘
```

## Data Flow: @Mention Event

```
1. User Mentions Bot
   └─> Teams sends Activity to webhook

2. Webhook Reception
   └─> POST /api/webhooks/teams/route.ts
       └─> Chat SDK validates signature
           └─> Routes to onNewMention handler

3. Event Handling (mention.ts)
   ├─> Acquire distributed lock (prevent duplicates)
   ├─> Subscribe to thread (if new)
   ├─> Validate message input
   └─> Fetch conversation history from Supabase

4. Context Building
   ├─> Retrieve last 10 messages
   ├─> Build system prompt with context
   └─> Format for OpenAI

5. AI Response Generation (ai-response.ts)
   ├─> Call OpenAI GPT-4
   ├─> Stream response to Teams
   └─> Handle errors/rate limits

6. Storage & Cleanup
   ├─> Store conversation in Supabase
   ├─> Release distributed lock
   └─> Log completion

7. Teams Display
   └─> Response appears in channel
```

## Component Responsibilities

### API Layer (`app/api/`)
- **Webhook Handler** - Entry point for all Teams events
  - Signature verification (Chat SDK handles)
  - Request parsing (Chat SDK handles)
  - Error recovery
  - Health checks

### Bot Logic Layer (`lib/bot/`)
- **Chat SDK Setup** - Bot initialization and configuration
- **Event Handlers** - Business logic for different event types
- **Prompts** - System prompts and context management
- **AI Integration** - OpenAI API calls and response generation

### Data Layer (`lib/supabase/`)
- **Client** - Database connections and queries
- **State Adapter** - Chat SDK state management interface
- **Schema** - Database structure definitions

### Utility Layer (`lib/utils/`)
- **Error Handling** - Custom error classes and recovery
- **Logging** - Structured logging for debugging
- **Types** - TypeScript definitions for type safety

## Design Patterns Used

### 1. State Adapter Pattern
```typescript
// Chat SDK expects state adapter with these methods:
- subscribe(threadId: string)        // Track thread
- unsubscribe(threadId: string)      // Stop tracking
- getSubscriptions()                 // List tracked threads
- acquireLock()                      // Concurrent safety
- releaseLock()                      // Cleanup
- set(key, value, ttl)              // Caching
- get(key)                           // Cache retrieval
```

**Why**: Chat SDK is platform-agnostic. Each platform implements the interface.

### 2. Adapter Pattern
```
Chat SDK
   ├─ TeamsAdapter        // Platform-specific
   ├─ SlackAdapter        // Could be added
   └─ DiscordAdapter      // Could be added
```

**Why**: Easy to support multiple chat platforms.

### 3. Handler Pattern
```typescript
// Event-driven architecture
bot.onNewMention(async (event) => {
  // Handler implementation
});

bot.onReaction(async (event) => {
  // Another handler (future)
});
```

**Why**: Clear separation of concerns for different event types.

### 4. Singleton Pattern
```typescript
let botInstance: Chat | null = null;

export function getChatBot(): Chat {
  if (!botInstance) {
    botInstance = initializeChatBot();
  }
  return botInstance;
}
```

**Why**: Single bot instance shared across requests in serverless environment.

### 5. Error Recovery Pattern
```typescript
try {
  // Operation
} catch (error) {
  if (isRetryableError(error)) {
    // Retry logic
  } else {
    // User-friendly error message
  }
}
```

**Why**: Distinguish recoverable errors from permanent failures.

## Concurrency & Safety

### Distributed Locks
**Problem**: Multiple webhook requests for same thread could process concurrently.

**Solution**: Acquire lock before processing, release after.

```typescript
// Prevents:
// Request A: "subscribe thread"
// Request B: "subscribe thread"  ← Duplicate!

// With lock:
// Request A: Acquire lock → Subscribe → Release lock
// Request B: Cannot acquire → Return "already processing"
```

### Thread Subscriptions
**Problem**: Track which threads bot is subscribed to across restarts.

**Solution**: Store subscriptions in Supabase.

```typescript
// Persists across:
// - Server restarts
// - Deployments
// - Serverless cold starts
```

## Performance Considerations

### Three-Tier Caching
1. **Database Indexes** - Fast SQL queries
   - thread_id index on conversations
   - expires_at index on locks/cache

2. **In-Memory Caching** (Future)
   - Cache recent conversations in memory
   - TTL-based expiration

3. **Chat Cache Table** - Persistent cache
   - OpenAI embeddings cache
   - Processed message cache

### Connection Pooling
- Supabase handles PostgreSQL connection pooling
- OpenAI SDK manages API connections
- Next.js handles HTTP keep-alive

## Security Architecture

### API Key Management
```
Sensitive Keys:
- TEAMS_BOT_APP_PASSWORD    → Used in signature verification
- SUPABASE_SERVICE_ROLE_KEY → Admin database access
- OPENAI_API_KEY            → API calls

Stored:
- Environment variables (Vercel dashboard)
- Never in git repository
- Only accessible to deployed functions
```

### Input Validation
```typescript
// Message validation
- Length checks (max 10,000 chars)
- Empty/whitespace checks
- For future: Rate limiting per user

// Webhook validation
- Chat SDK handles signature verification
- Checks timestamp to prevent replay attacks
```

### Database Security
```
- RLS disabled for MVP (service role has full access)
- For production: Configure RLS policies for row-level access
- Service role key restricted to necessary operations
- Anon key for read-only operations
```

## Scalability Design

### Serverless Architecture
- No servers to manage
- Auto-scales with demand
- Pay only for usage
- Cold start overhead handled by Chat SDK warmup

### Horizontal Scaling
```
Multiple Vercel instances:
1. Load balanced by infrastructure
2. Distributed locks prevent conflicts
3. Shared Supabase handles state
4. Stateless design (no session affinity needed)
```

### Database Scalability
- PostgreSQL indexes for fast queries
- Connection pooling built-in
- Supabase Pro plan scales with load
- Vacuum jobs clean up expired data

## Error Handling Strategy

### Error Types & Responses

```
Network Errors (Retryable)
└─> Wait & retry with backoff
    └─> After 3 attempts: User message "Try again later"

Rate Limit Errors (Retryable)
└─> Wait Retry-After seconds
    └─> User message: "Please wait a moment"

Validation Errors (Not retryable)
└─> Reject immediately
    └─> User message: "Invalid input"

API Errors (Sometimes retryable)
└─> Determine if retryable
    └─> If yes: Retry
    └─> If no: User message "Service unavailable"
```

### Logging Strategy
```
Development:
- Human-readable format
- Full stack traces
- Detailed context

Production:
- JSON format for log aggregation
- Structured fields for querying
- Sensitive data redacted
```

## State Management Strategy

### Two-Tier State Storage

**Volatile** (per-request)
- Local variables during endpoint execution
- Discarded after response

**Persistent** (across requests)
- Conversations table - stores all history
- Subscriptions table - tracks threads
- Locks table - manages concurrency
- Cache table - temporary data

## Future Extensibility

### Adding Pattern Matching (V2)
```
1. Add handler: lib/bot/handlers/message.ts
2. Hook it: bot.onNewMessage(async (event) => { ... })
3. Implement pattern matching logic
4. Store in same tables (backward compatible)
```

### Adding Slash Commands (V2)
```
1. Add handler: lib/bot/handlers/commands.ts
2. Hook it: bot.onSlashCommand(async (event) => { ... })
3. Create command router
4. Add command-specific response formatting
```

### Supporting More Platforms
```
1. Install platform adapter: npm install @chat-adapter/slack
2. Register in chat.ts: adapters: { slack: new SlackAdapter(...) }
3. Same handlers work (platform abstraction layer)
4. Platform-specific formatting handled by adapters
```

## Testing Strategy

### Unit Tests
- Error handling functions
- Message validation
- Prompt building

### Integration Tests
- Supabase operations
- OpenAI API calls
- Event handling flow

### End-to-End Tests
- Teams webhook flow
- Multi-turn conversations
- Error scenarios

## Monitoring & Observability

### Key Metrics
- Response time (target: < 3s)
- Error rate (target: < 0.1%)
- API usage (OpenAI tokens)
- Database query performance

### Logging Points
- Webhook received
- Lock acquired/released
- Conversation stored
- AI response generated
- Errors at each stage

### Alerting
- Setup: High error rate (> 1%)
- Setup: Response time SLA breach
- Setup: API quota warnings
- Setup: Database connection failures

## Cost Optimization

### Vercel
- Serverless only pay for execution
- Free tier sufficient for MVP
- Pro plan for production

### Supabase
- Free tier: 500MB storage, basic performance
- Pro plan: $25/month for more resources
- Auto-scaling with usage

### OpenAI
- GPT-4: $0.03-0.06 per 1K tokens
- Streaming reduces perceived latency
- Context caching (future optimization)

---

This architecture is designed to be:
✅ **Scalable** - Handles growth without changes
✅ **Maintainable** - Clear structure and patterns
✅ **Extensible** - Easy to add features
✅ **Reliable** - Error handling and recovery
✅ **Cost-Effective** - Serverless pay-as-you-go
