// Chat SDK State Adapter implementation using Supabase PostgreSQL

import { supabaseAdmin } from "@/lib/supabase/client";
import { logger } from "@/lib/utils/logger";
import { SupabaseError } from "@/lib/utils/errors";

/**
 * PostgreSQL State Adapter for Chat SDK
 *
 * Implements three core capabilities:
 * 1. Thread Subscriptions - Track which threads the bot is subscribed to
 * 2. Distributed Locks - Prevent duplicate message processing
 * 3. Caching - Key-value store with TTL support
 */

export class SupabaseStateAdapter {
  private lockTTL = 30; // seconds

  // ============= Subscriptions (Thread Management) =============

  async subscribe(threadId: string, onExpire?: () => Promise<void>): Promise<void> {
    try {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 365); // Expire after 1 year

      const { error } = await supabaseAdmin
        .from("chat_subscriptions")
        .upsert(
          {
            thread_id: threadId,
            channel_id: threadId.split(":")[1] || "",
            adapter_type: "teams",
            expires_at: expiresAt.toISOString(),
          },
          { onConflict: "thread_id" }
        );

      if (error) throw error;
      logger.debug("Thread subscribed", { threadId });
    } catch (error) {
      logger.error("Failed to subscribe thread", error as Error, { threadId });
      throw new SupabaseError("Failed to subscribe thread", error);
    }
  }

  async unsubscribe(threadId: string): Promise<void> {
    try {
      const { error } = await supabaseAdmin
        .from("chat_subscriptions")
        .delete()
        .eq("thread_id", threadId);

      if (error) throw error;
      logger.debug("Thread unsubscribed", { threadId });
    } catch (error) {
      logger.error("Failed to unsubscribe thread", error as Error, { threadId });
      throw new SupabaseError("Failed to unsubscribe thread", error);
    }
  }

  async getSubscriptions(): Promise<string[]> {
    try {
      const { data, error } = await supabaseAdmin
        .from("chat_subscriptions")
        .select("thread_id")
        .gt("expires_at", new Date().toISOString());

      if (error) throw error;
      const threadIds = (data || []).map((row: any) => row.thread_id);
      logger.debug("Subscriptions retrieved", { count: threadIds.length });
      return threadIds;
    } catch (error) {
      logger.error("Failed to get subscriptions", error as Error);
      throw new SupabaseError("Failed to get subscriptions", error);
    }
  }

  async isSubscribed(threadId: string): Promise<boolean> {
    try {
      const { data, error } = await supabaseAdmin
        .from("chat_subscriptions")
        .select("id")
        .eq("thread_id", threadId)
        .gt("expires_at", new Date().toISOString())
        .single();

      if (error && error.code !== "PGRST116") throw error; // PGRST116 = no rows
      return !!data;
    } catch (error) {
      logger.error("Failed to check subscription", error as Error, { threadId });
      throw new SupabaseError("Failed to check subscription", error);
    }
  }

  // ============= Distributed Locks =============

  async acquireLock(
    threadId: string,
    lockKey: string,
    ownerId: string
  ): Promise<boolean> {
    try {
      const expiresAt = new Date();
      expiresAt.setSeconds(expiresAt.getSeconds() + this.lockTTL);

      const { error } = await supabaseAdmin.from("chat_locks").insert({
        thread_id: threadId,
        lock_key: lockKey,
        expires_at: expiresAt.toISOString(),
        owner_id: ownerId,
      });

      // If unique constraint violation, lock is already held
      if (error?.code === "23505") {
        logger.debug("Lock already held", { lockKey });
        return false;
      }

      if (error) throw error;
      logger.debug("Lock acquired", { lockKey });
      return true;
    } catch (error) {
      logger.error("Failed to acquire lock", error as Error, { lockKey });
      throw new SupabaseError("Failed to acquire lock", error);
    }
  }

  async releaseLock(lockKey: string, ownerId: string): Promise<void> {
    try {
      const { error } = await supabaseAdmin
        .from("chat_locks")
        .delete()
        .eq("lock_key", lockKey)
        .eq("owner_id", ownerId);

      if (error) throw error;
      logger.debug("Lock released", { lockKey });
    } catch (error) {
      logger.error("Failed to release lock", error as Error, { lockKey });
      throw new SupabaseError("Failed to release lock", error);
    }
  }

  async cleanupExpiredLocks(): Promise<void> {
    try {
      const { error } = await supabaseAdmin
        .from("chat_locks")
        .delete()
        .lt("expires_at", new Date().toISOString());

      if (error) throw error;
      logger.debug("Expired locks cleaned up");
    } catch (error) {
      logger.error("Failed to cleanup expired locks", error as Error);
      throw new SupabaseError("Failed to cleanup expired locks", error);
    }
  }

  // ============= Caching with TTL =============

  async set(
    key: string,
    value: Record<string, unknown>,
    ttlSeconds: number = 3600
  ): Promise<void> {
    try {
      const expiresAt = new Date();
      expiresAt.setSeconds(expiresAt.getSeconds() + ttlSeconds);

      const { error } = await supabaseAdmin.from("chat_cache").upsert(
        {
          key,
          value,
          expires_at: expiresAt.toISOString(),
        },
        { onConflict: "key" }
      );

      if (error) throw error;
      logger.debug("Cache set", { key, ttl: ttlSeconds });
    } catch (error) {
      logger.error("Failed to set cache", error as Error, { key });
      throw new SupabaseError("Failed to set cache", error);
    }
  }

  async get(key: string): Promise<Record<string, unknown> | null> {
    try {
      const { data, error } = await supabaseAdmin
        .from("chat_cache")
        .select("value")
        .eq("key", key)
        .gt("expires_at", new Date().toISOString())
        .single();

      if (error && error.code !== "PGRST116") throw error; // PGRST116 = no rows
      return data?.value || null;
    } catch (error) {
      logger.error("Failed to get cache", error as Error, { key });
      throw new SupabaseError("Failed to get cache", error);
    }
  }

  async delete(key: string): Promise<void> {
    try {
      const { error } = await supabaseAdmin
        .from("chat_cache")
        .delete()
        .eq("key", key);

      if (error) throw error;
      logger.debug("Cache deleted", { key });
    } catch (error) {
      logger.error("Failed to delete cache", error as Error, { key });
      throw new SupabaseError("Failed to delete cache", error);
    }
  }

  async cleanupExpiredCache(): Promise<void> {
    try {
      const { error } = await supabaseAdmin
        .from("chat_cache")
        .delete()
        .lt("expires_at", new Date().toISOString());

      if (error) throw error;
      logger.debug("Expired cache cleaned up");
    } catch (error) {
      logger.error("Failed to cleanup expired cache", error as Error);
      throw new SupabaseError("Failed to cleanup expired cache", error);
    }
  }
}

// Export singleton instance
export const stateAdapter = new SupabaseStateAdapter();
