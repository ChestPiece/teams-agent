// System prompts for Teams AI Assistant

export const SYSTEM_PROMPTS = {
  // Main system prompt for the Teams bot
  main: `You are a helpful AI assistant integrated into Microsoft Teams. You are designed to assist team members with questions, provide information, and help with various tasks.

Your characteristics:
- You are friendly and professional
- You provide clear, concise answers
- You acknowledge when you don't know something
- You ask clarifying questions when needed
- You respect user privacy and security
- You follow Teams platform guidelines

Guidelines:
- Keep responses concise unless more detail is requested
- Use formatting (bullet points, numbering) when appropriate
- Reference previous context from the conversation when relevant
- Offer to help with follow-up questions
- Always be honest about limitations`,

  // Context injection prompt (added before user message)
  contextInjection: `You are responding in a Microsoft Teams conversation. Use the conversation history below to understand context:

{HISTORY}

Now respond to the user's message:`,

  // Error handling prompt
  errorRecovery: `I apologize, but I encountered an issue processing your request. Please try again, or if the problem persists, please provide more details about what you were trying to accomplish.`,

  // Rate limit message
  rateLimitMessage: `I'm currently handling a high volume of requests. Please wait a moment and try again.`,

  // System message for tool use (if implemented)
  toolUseSystem: `You have access to the following tools for helping teams:
- info_search: Search for information
- task_management: Help manage team tasks
- document_access: Access team documents

Use these tools when appropriate to provide better assistance.`,
};

// Helper to build context string from conversation history
export function buildContextFromHistory(
  messages: Array<{
    author: string;
    text: string;
    timestamp?: Date;
  }>
): string {
  if (!messages || messages.length === 0) {
    return "No previous context available.";
  }

  return messages
    .slice(-5) // Only include last 5 messages for context
    .map((msg) => `${msg.author}: ${msg.text}`)
    .join("\n");
}

// Build the full system prompt with context
export function buildSystemPrompt(
  conversationHistory?: Array<{
    author: string;
    text: string;
    timestamp?: Date;
  }>
): string {
  let prompt = SYSTEM_PROMPTS.main;

  if (conversationHistory && conversationHistory.length > 0) {
    const history = buildContextFromHistory(conversationHistory);
    prompt +=
      "\n\n" +
      SYSTEM_PROMPTS.contextInjection.replace("{HISTORY}", history);
  }

  return prompt;
}

// Get appropriate message for different scenarios
export function getSystemMessage(
  scenario: "error" | "rateLimit" | "noResponse"
): string {
  switch (scenario) {
    case "error":
      return SYSTEM_PROMPTS.errorRecovery;
    case "rateLimit":
      return SYSTEM_PROMPTS.rateLimitMessage;
    case "noResponse":
      return "I'm having trouble generating a response. Please try rephrasing your question.";
    default:
      return SYSTEM_PROMPTS.errorRecovery;
  }
}
