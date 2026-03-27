// Chat SDK instance initialization for Teams

import { Chat } from "chat";
import { createTeamsAdapter } from "@chat-adapter/teams";
import { createPostgresState } from "@chat-adapter/state-pg";
import { logger } from "@/lib/utils/logger";
import { handleMention } from "@/lib/bot/handlers/mention";

/**
 * Initialize Chat SDK instance with Teams adapter
 * This is the main bot configuration
 */
export async function initializeChatBot(): Promise<Chat> {
  try {
    if (!process.env.TEAMS_BOT_APP_ID) {
      throw new Error("Missing TEAMS_BOT_APP_ID environment variable");
    }

    if (!process.env.TEAMS_BOT_APP_PASSWORD) {
      throw new Error("Missing TEAMS_BOT_APP_PASSWORD environment variable");
    }

    if (!process.env.DATABASE_URL) {
      throw new Error("Missing DATABASE_URL environment variable");
    }
    const teamsAdapter = createTeamsAdapter({
      appId: process.env.TEAMS_BOT_APP_ID!,
      appPassword: process.env.TEAMS_BOT_APP_PASSWORD!,
    });

    const stateAdapter = createPostgresState({
      url: process.env.DATABASE_URL!,
    });

    // Connect to database
    await stateAdapter.connect();

    const bot = new Chat({
      userName: "TeamsAgent",
      adapters: {
        teams: teamsAdapter,
      },
      state: stateAdapter,
    });

    // Register event handlers
    bot.onNewMention(async (event: any) => {
      try {
        logger.debug("onNewMention event triggered");

        // Extract message and user info from Teams event
        const threadId = event.thread?.id;
        const userId = event.from?.id;
        const userName = event.from?.name;
        const message = event.text;

        if (!threadId || !userId || !userName || !message) {
          logger.warn("Missing required fields in mention event", {
            hasThreadId: !!threadId,
            hasUserId: !!userId,
            hasUserName: !!userName,
            hasMessage: !!message,
          });
          return;
        }

        // Handle the mention
        const result = await handleMention({
          threadId,
          channelId: event.channel?.id || "",
          userId,
          userName,
          message,
          timestamp: event.timestamp,
        });

        if (result.success && result.response) {
          // Post response back to Teams
          await event.thread!.post({
            markdown: result.response,
          });
          logger.info("Response posted to Teams", { threadId });
        } else if (result.error) {
          // Post error message
          await event.thread!.post({
            markdown: `I encountered an error: ${result.error}`,
          });
          logger.error("Error response posted: " + result.error, new Error(result.error));
        }
      } catch (error) {
        logger.error("Error in onNewMention handler", error as Error);
        try {
          await event.thread?.post({
            markdown:
              "I apologize, but I encountered an unexpected error. Please try again later.",
          });
        } catch (postError) {
          logger.error("Failed to post error message", postError as Error);
        }
      }
    });

    // Log successful initialization
    logger.info("Chat SDK bot initialized successfully", {
      adapters: ["teams"],
      stateAdapter: "postgresql",
    });

    return bot;
  } catch (error) {
    logger.error("Failed to initialize chat bot", error as Error);
    throw error;
  }
}

// Export singleton instance
let botInstance: Chat | null = null;
let initPromise: Promise<Chat> | null = null;

export async function getChatBot(): Promise<Chat> {
  if (botInstance) {
    return botInstance;
  }
  if (!initPromise) {
    initPromise = initializeChatBot();
  }
  botInstance = await initPromise;
  return botInstance;
}

/**
 * Get the webhook routes that Chat SDK needs
 * This is called when setting up the API endpoint
 */
export async function getBotWebhookRoutes() {
  const bot = await getChatBot();
  return bot.webhooks;
}
