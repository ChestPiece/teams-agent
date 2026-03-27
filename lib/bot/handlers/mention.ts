// @Mention event handler for Teams

import { logger } from "@/lib/utils/logger";
import {
  generateAIResponse,
  validateUserMessage,
} from "@/lib/bot/handlers/ai-response";
import {
  ChatError,
  getErrorMessage,
  isRetryableError,
} from "@/lib/utils/errors";

export interface MentionEventData {
  threadId: string;
  channelId: string;
  userId: string;
  userName: string;
  message: string;
  timestamp?: Date;
}

/**
 * Handle @mention events from Teams
 * This is the core entry point for the bot's conversation logic
 */
export async function handleMention(
  event: MentionEventData
): Promise<{
  success: boolean;
  response?: string;
  error?: string;
}> {
  const startTime = Date.now();

  try {
    logger.info("@mention event received", {
      threadId: event.threadId,
      userName: event.userName,
    });

    // 1. Validate the message
    const validation = validateUserMessage(event.message);
    if (!validation.valid) {
      logger.warn("Invalid message", { error: validation.error });
      return {
        success: false,
        error: validation.error,
      };
    }

    // 2. Generate AI response
    let aiResponse: string;
    try {
      aiResponse = await generateAIResponse(event.message);
    } catch (error) {
      if (isRetryableError(error)) {
        logger.warn("Retryable error during AI generation");
        throw error;
      }
      throw error;
    }

    logger.info("AI response generated", {
      threadId: event.threadId,
      responseLength: aiResponse.length,
    });

    const processingTime = Date.now() - startTime;
    logger.info("@mention processing completed", {
      threadId: event.threadId,
      processingTime,
    });

    return {
      success: true,
      response: aiResponse,
    };
  } catch (error) {
    const errorMessage = getErrorMessage(error);
    logger.error("@mention handling failed", error as Error, {
      threadId: event.threadId,
      processingTime: Date.now() - startTime,
    });

    return {
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * Handle subscription-based messages (multi-turn conversations)
 * This is called for messages in threads where the bot is already subscribed
 */
export async function handleSubscribedMessage(
  event: MentionEventData
): Promise<{
  success: boolean;
  response?: string;
  error?: string;
}> {
  try {
    logger.debug("Subscribed message received", {
      threadId: event.threadId,
      userName: event.userName,
    });

    // Check if thread is still subscribed
    const isSubscribed = await stateAdapter.isSubscribed(event.threadId);
    if (!isSubscribed) {
      logger.debug("Thread no longer subscribed, unsubscribing", {
        threadId: event.threadId,
      });
      return {
        success: false,
        error: "Thread subscription expired",
      };
    }

    // For MVP, we only handle @mentions, not all messages
    // Pattern matching and auto-responses are deferred to V2
    // This is just a placeholder for future functionality

    logger.debug("Subscribed message handling (placeholder for V2)", {
      threadId: event.threadId,
    });

    return {
      success: false,
      error: "Subscribed message handling not yet implemented (V2 feature)",
    };
  } catch (error) {
    logger.error("Subscribed message handling failed", error as Error, {
      threadId: event.threadId,
    });
    return {
      success: false,
      error: getErrorMessage(error),
    };
  }
}
