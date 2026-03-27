// OpenAI integration and response generation

import OpenAI from "openai";
import { logger } from "@/lib/utils/logger";
import { OpenAIError, RateLimitError } from "@/lib/utils/errors";
import { buildSystemPrompt } from "@/lib/bot/prompts";

let openai: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openai) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("Missing OPENAI_API_KEY environment variable");
    }
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  return openai;
}

export interface AIResponseOptions {
  conversationHistory?: Array<{
    author: string;
    text: string;
    timestamp?: Date;
  }>;
  maxTokens?: number;
  temperature?: number;
}

/**
 * Generate an AI response using OpenAI GPT-4
 * Supports streaming for real-time response delivery to Teams
 */
export async function generateAIResponse(
  userMessage: string,
  options: AIResponseOptions = {}
): Promise<string> {
  try {
    const {
      conversationHistory = [],
      maxTokens = 2000,
      temperature = 0.7,
    } = options;

    const systemPrompt = buildSystemPrompt(conversationHistory);

    logger.debug("Generating AI response", {
      messageLength: userMessage.length,
      historyLength: conversationHistory.length,
    });

    const completion = await getOpenAIClient().chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userMessage,
        },
      ],
      max_tokens: maxTokens,
      temperature,
    });

    const response =
      completion.choices[0].message.content ||
      "I was unable to generate a response.";

    logger.info("AI response generated", {
      inputTokens: completion.usage?.prompt_tokens,
      outputTokens: completion.usage?.completion_tokens,
      totalTokens: completion.usage?.total_tokens,
    });

    return response;
  } catch (error) {
    if (error instanceof OpenAI.RateLimitError) {
      logger.warn("OpenAI rate limit exceeded");
      throw new RateLimitError(60);
    }

    if (error instanceof OpenAI.APIError) {
      logger.error("OpenAI API error", error as Error);
      throw new OpenAIError(`OpenAI API error: ${error.message}`, error);
    }

    logger.error("Failed to generate AI response", error as Error);
    throw new OpenAIError("Failed to generate AI response", error);
  }
}

/**
 * Generate streaming AI response for real-time delivery
 * Yields chunks of text as they are generated
 */
export async function* generateAIResponseStream(
  userMessage: string,
  options: AIResponseOptions = {}
): AsyncGenerator<string> {
  try {
    const {
      conversationHistory = [],
      maxTokens = 2000,
      temperature = 0.7,
    } = options;

    const systemPrompt = buildSystemPrompt(conversationHistory);

    logger.debug("Generating streaming AI response", {
      messageLength: userMessage.length,
    });

    const stream = await getOpenAIClient().chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userMessage,
        },
      ],
      max_tokens: maxTokens,
      temperature,
      stream: true,
    });

    let totalTokens = 0;
    for await (const chunk of stream) {
      const delta = chunk.choices[0].delta;

      if (delta.content) {
        yield delta.content;
        totalTokens += delta.content.length; // Approximate token count
      }
    }

    logger.info("Streaming AI response completed", {
      approximateTokens: totalTokens,
    });
  } catch (error) {
    if (error instanceof OpenAI.RateLimitError) {
      logger.warn("OpenAI rate limit exceeded (streaming)");
      throw new RateLimitError(60);
    }

    if (error instanceof OpenAI.APIError) {
      logger.error("OpenAI API error (streaming)", error as Error);
      throw new OpenAIError(`OpenAI API error: ${error.message}`, error);
    }

    logger.error("Failed to generate streaming AI response", error as Error);
    throw new OpenAIError("Failed to generate streaming AI response", error);
  }
}

/**
 * Validate that the user message is appropriate and not empty
 */
export function validateUserMessage(message: string): {
  valid: boolean;
  error?: string;
} {
  if (!message) {
    return { valid: false, error: "Message is empty" };
  }

  if (message.trim().length === 0) {
    return { valid: false, error: "Message contains only whitespace" };
  }

  if (message.length > 10000) {
    return {
      valid: false,
      error: "Message exceeds maximum length of 10000 characters",
    };
  }

  return { valid: true };
}
