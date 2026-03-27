// Teams Agent Type Definitions

export interface TeamsBotUser {
  id: string;
  name: string;
  email?: string;
}

export interface ThreadContext {
  threadId: string;
  channelId: string;
  userId: string;
  userName: string;
  messages: Array<{
    id: string;
    text: string;
    author: TeamsBotUser;
    timestamp: Date;
  }>;
}

export interface ConversationMessage {
  id: string;
  thread_id: string;
  user_id: string;
  user_name: string;
  message: string;
  response?: string;
  created_at: Date;
  context?: Record<string, unknown>;
}

export interface AIResponse {
  text: string;
  tokens_used: number;
  model: string;
}

export interface ChatSDKConfig {
  botName: string;
  botId: string;
  teamsAppId: string;
}

export interface LogEntry {
  level: "debug" | "info" | "warn" | "error";
  timestamp: Date;
  message: string;
  context?: Record<string, unknown>;
  error?: Error;
}
