// Supabase schema definitions for Teams Agent

/**
 * Database schema for Teams AI Agent
 *
 * This file defines the structure of all Supabase tables.
 * Run these SQL commands in Supabase to create the tables.
 */

export const DATABASE_SCHEMA = {
  // Main conversation history table
  teams_conversations: {
    tableName: "teams_conversations",
    sql: `
      CREATE TABLE IF NOT EXISTS teams_conversations (
        id BIGSERIAL PRIMARY KEY,
        thread_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        user_name TEXT NOT NULL,
        message TEXT NOT NULL,
        response TEXT,
        context JSONB,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      );

      CREATE INDEX IF NOT EXISTS idx_teams_conversations_thread_id ON teams_conversations(thread_id);
      CREATE INDEX IF NOT EXISTS idx_teams_conversations_user_id ON teams_conversations(user_id);
      CREATE INDEX IF NOT EXISTS idx_teams_conversations_created_at ON teams_conversations(created_at DESC);
    `,
  },

  // Chat SDK subscriptions for state adapter
  chat_subscriptions: {
    tableName: "chat_subscriptions",
    sql: `
      CREATE TABLE IF NOT EXISTS chat_subscriptions (
        id BIGSERIAL PRIMARY KEY,
        thread_id TEXT NOT NULL UNIQUE,
        channel_id TEXT NOT NULL,
        adapter_type TEXT NOT NULL,
        subscribed_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        expires_at TIMESTAMP WITH TIME ZONE,
        metadata JSONB
      );

      CREATE INDEX IF NOT EXISTS idx_chat_subscriptions_thread_id ON chat_subscriptions(thread_id);
      CREATE INDEX IF NOT EXISTS idx_chat_subscriptions_channel_id ON chat_subscriptions(channel_id);
      CREATE INDEX IF NOT EXISTS idx_chat_subscriptions_expires_at ON chat_subscriptions(expires_at);
    `,
  },

  // Distributed locks for concurrent message processing
  chat_locks: {
    tableName: "chat_locks",
    sql: `
      CREATE TABLE IF NOT EXISTS chat_locks (
        id BIGSERIAL PRIMARY KEY,
        thread_id TEXT NOT NULL,
        lock_key TEXT NOT NULL UNIQUE,
        acquired_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        owner_id TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_chat_locks_thread_id ON chat_locks(thread_id);
      CREATE INDEX IF NOT EXISTS idx_chat_locks_expires_at ON chat_locks(expires_at);
    `,
  },

  // Cache table for state adapter TTL support
  chat_cache: {
    tableName: "chat_cache",
    sql: `
      CREATE TABLE IF NOT EXISTS chat_cache (
        id BIGSERIAL PRIMARY KEY,
        key TEXT NOT NULL UNIQUE,
        value JSONB NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_chat_cache_key ON chat_cache(key);
      CREATE INDEX IF NOT EXISTS idx_chat_cache_expires_at ON chat_cache(expires_at);
    `,
  },

  // User preferences (for future V2 features)
  teams_user_preferences: {
    tableName: "teams_user_preferences",
    sql: `
      CREATE TABLE IF NOT EXISTS teams_user_preferences (
        id BIGSERIAL PRIMARY KEY,
        user_id TEXT NOT NULL UNIQUE,
        user_name TEXT NOT NULL,
        preferences JSONB,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      );

      CREATE INDEX IF NOT EXISTS idx_teams_user_preferences_user_id ON teams_user_preferences(user_id);
    `,
  },
};

// Types for database records
export interface ConversationRecord {
  id: number;
  thread_id: string;
  user_id: string;
  user_name: string;
  message: string;
  response: string | null;
  context: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface SubscriptionRecord {
  id: number;
  thread_id: string;
  channel_id: string;
  adapter_type: string;
  subscribed_at: string;
  expires_at: string | null;
  metadata: Record<string, unknown> | null;
}

export interface LockRecord {
  id: number;
  thread_id: string;
  lock_key: string;
  acquired_at: string;
  expires_at: string;
  owner_id: string | null;
}

export interface CacheRecord {
  id: number;
  key: string;
  value: Record<string, unknown>;
  created_at: string;
  expires_at: string;
}

export interface UserPreferenceRecord {
  id: number;
  user_id: string;
  user_name: string;
  preferences: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

/**
 * Setup instructions for Supabase:
 *
 * 1. Go to your Supabase project dashboard
 * 2. Click on "SQL Editor" in the left sidebar
 * 3. Create a new query and paste the SQL from DATABASE_SCHEMA
 * 4. Run each schema's SQL command in order
 * 5. Ensure RLS (Row Level Security) is disabled for state adapter tables
 *    (or configure appropriate policies if needed)
 */
