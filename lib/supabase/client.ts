// Supabase client initialization

import { createClient } from "@supabase/supabase-js";
import { logger } from "@/lib/utils/logger";

if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL environment variable");
}

if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable");
}

if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY environment variable");
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Public client for general queries
export const supabaseClient = createClient(supabaseUrl, anonKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
  db: {
    schema: "public",
  },
});

// Service role client for admin operations (state adapter)
export const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
  db: {
    schema: "public",
  },
});

logger.info("Supabase clients initialized");

// Helper functions for common operations

export async function storeConversation(
  threadId: string,
  userId: string,
  userName: string,
  message: string,
  response?: string,
  context?: Record<string, unknown>
) {
  try {
    const { error } = await supabaseClient.from("teams_conversations").insert({
      thread_id: threadId,
      user_id: userId,
      user_name: userName,
      message,
      response,
      context,
      created_at: new Date().toISOString(),
    });

    if (error) throw error;
    logger.debug("Conversation stored", { threadId, userId });
  } catch (error) {
    logger.error("Failed to store conversation", error as Error, {
      threadId,
      userId,
    });
    throw error;
  }
}

export async function getConversationHistory(
  threadId: string,
  limit: number = 10
) {
  try {
    const { data, error } = await supabaseClient
      .from("teams_conversations")
      .select("*")
      .eq("thread_id", threadId)
      .order("created_at", { ascending: true })
      .limit(limit);

    if (error) throw error;
    logger.debug("Conversation history retrieved", { threadId, count: data?.length });
    return data || [];
  } catch (error) {
    logger.error("Failed to retrieve conversation history", error as Error, {
      threadId,
    });
    throw error;
  }
}
