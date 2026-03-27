# Teams AI Agent - File Reference Guide

Quick reference for all project files and their purposes.

## Core Application Files

### API Endpoint
- **`app/api/webhooks/teams/route.ts`**
  - Microsoft Teams webhook handler
  - Receives all Teams activity events
  - Routes requests to Chat SDK
  - Returns 200 status to prevent Teams retries

### UI Pages
- **`app/layout.tsx`** - Root HTML layout wrapper
- **`app/page.tsx`** - Home page (displays bot status)

## Bot Core Logic

### Chat SDK Setup
- **`lib/bot/chat.ts`**
  - Initializes Chat SDK with Teams adapter
  - Registers `onNewMention` event handler
  - Posts responses back to Teams
  - Exports bot instance singleton

### Event Handlers
- **`lib/bot/handlers/mention.ts`**
  - Handles @mention events from Teams
  - Acquires/releases distributed locks
  - Manages thread subscriptions
  - Calls AI response generator
  - Stores conversations in Supabase

- **`lib/bot/handlers/ai-response.ts`**
  - OpenAI GPT-4 integration
  - Generates both standard and streaming responses
  - Validates user messages
  - Handles rate limits and API errors
  - Passes conversation context to AI

### Configuration
- **`lib/bot/prompts.ts`**
  - System prompts for Teams assistant
  - Context building from conversation history
  - Error recovery messages
  - rate limit handling responses

## Database & State Management

### Supabase Integration
- **`lib/supabase/client.ts`**
  - Initializes Supabase clients (public + admin)
  - Helper functions for storing/retrieving conversations
  - Error handling for database operations

- **`lib/supabase/schema.ts`**
  - TypeScript interfaces for all database tables
  - SQL schema definitions for 4 tables
  - Setup instructions for Supabase

- **`lib/supabase/state-adapter.ts`**
  - Implements Chat SDK state adapter interface
  - Manages subscriptions (threading)
  - Handles distributed locks (concurrency safety)
  - Provides caching with TTL support

## Utilities

### Error Handling
- **`lib/utils/errors.ts`**
  - Custom error classes (ChatError, OpenAIError, SupabaseError, etc.)
  - Error classification helpers
  - Retry logic detection
  - User-friendly error message extraction

### Logging
- **`lib/utils/logger.ts`**
  - Structured logging system
  - Development vs production output formats
  - Configurable log levels
  - Error stack trace capture

## Type Definitions
- **`lib/types/index.ts`**
  - TeamsBotUser interface
  - ThreadContext interface with message history
  - ConversationMessage database record type
  - AIResponse interface
  - ChatSDKConfig interface
  - LogEntry interface

## Configuration Files

### Environment
- **`.env.example`** - Template for environment variables
- **`.env.local`** - Local development secrets (git-ignored)

### Project Setup
- **`package.json`** - Dependencies and scripts
- **`tsconfig.json`** - TypeScript configuration with path aliases
- **`next.config.js`** - Next.js configuration
- **`README.md`** - Comprehensive project documentation

## Database Schema

### Four Supabase Tables

1. **`teams_conversations`**
   - thread_id, user_id, user_name, message, response
   - Stores all conversation history
   - Indexes: thread_id, user_id, created_at

2. **`chat_subscriptions`**
   - thread_id (unique), channel_id, adapter_type
   - Tracks which threads bot is subscribed to
   - Includes expiration dates

3. **`chat_locks`**
   - thread_id, lock_key (unique), owner_id
   - Prevents duplicate concurrent processing
   - TTL-based expiration

4. **`chat_cache`**
   - key (unique), value (JSONB), expires_at
   - Key-value store with TTL support
   - Used for temporary data caching

## Dependency Summary

### Core Dependencies
- `@chat-sdk/core` - Chat SDK framework
- `@chat-adapter/teams` - Teams integration
- `@supabase/supabase-js` - Supabase client
- `openai` - OpenAI API client
- `next` - Next.js framework
- `react` - React library

### Dev Dependencies
- `typescript` - TypeScript compiler
- `@types/*` - Type definitions for Node/React
- `eslint` - Code linting
- `tailwindcss` - CSS framework (already included)

## Common Tasks

### Add New Event Handler
1. Create new file in `lib/bot/handlers/`
2. Implement handler function
3. Register in `lib/bot/chat.ts` with Bot.on*() method

### Add Database Table
1. Define SQL in `lib/supabase/schema.ts`
2. Run SQL in Supabase SQL Editor
3. Create TypeScript interface in `lib/types/index.ts`
4. Add helper functions in `lib/supabase/client.ts`

### Add New Utility
1. Create file in `lib/utils/`
2. Export singleton instance or functions
3. Import in needed files

### Add New Type
1. Add interface to `lib/types/index.ts`
2. Export and import where needed

## File Size Reference

These are implemented with best practices:
- Single responsibility per file
- Modular structure for easy testing
- Clear separation of concerns
- Comprehensive error handling
- Full TypeScript typing

## Next: V2 Features

When adding V2 features, follow the same structure:
- Create in appropriate `lib/bot/handlers/` subdirectory
- Add types to `lib/types/index.ts`
- Add database tables if needed in `lib/supabase/schema.ts`
- Create utilities in `lib/utils/` if reusable
- Add tests alongside implementation

---

**Quick Navigation**:
- Bot logic: `lib/bot/`
- Database: `lib/supabase/`
- Utilities: `lib/utils/`
- Types: `lib/types/`
- API: `app/api/`
