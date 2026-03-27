// Error handling utilities for Teams Agent

export class ChatError extends Error {
  constructor(
    public message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = "ChatError";
  }
}

export class SupabaseError extends ChatError {
  constructor(message: string, public originalError?: unknown) {
    super(message, "SUPABASE_ERROR", 500);
    this.name = "SupabaseError";
  }
}

export class OpenAIError extends ChatError {
  constructor(message: string, public originalError?: unknown) {
    super(message, "OPENAI_ERROR", 500);
    this.name = "OpenAIError";
  }
}

export class TeamsError extends ChatError {
  constructor(message: string, public originalError?: unknown) {
    super(message, "TEAMS_ERROR", 500);
    this.name = "TeamsError";
  }
}

export class ValidationError extends ChatError {
  constructor(message: string) {
    super(message, "VALIDATION_ERROR", 400);
    this.name = "ValidationError";
  }
}

export class RateLimitError extends ChatError {
  constructor(public retryAfter: number = 60) {
    super("Rate limit exceeded", "RATE_LIMIT_ERROR", 429);
    this.name = "RateLimitError";
  }
}

// Helper to get user-friendly error messages
export function getErrorMessage(error: unknown): string {
  if (error instanceof ChatError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "An unexpected error occurred";
}

// Helper to check if error is retryable
export function isRetryableError(error: unknown): boolean {
  if (error instanceof RateLimitError) return true;
  if (error instanceof SupabaseError) return true;
  if (error instanceof OpenAIError) {
    const msg = error.message.toLowerCase();
    return msg.includes("timeout") || msg.includes("connection");
  }
  return false;
}
