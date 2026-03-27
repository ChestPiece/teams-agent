// Teams webhook endpoint
// POST /api/webhooks/teams

import { NextRequest, NextResponse } from "next/server";
import { getBotWebhookRoutes } from "@/lib/bot/chat";
import { logger } from "@/lib/utils/logger";

export const runtime = "nodejs";

/**
 * Teams webhook handler
 * Receives all Teams events and routes them to Chat SDK
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    logger.debug("Teams webhook received", {
      type: body.type,
      hasActivityBody: !!body.from,
    });

    // Get the bot's webhook handler
    const webhookRoutes = await getBotWebhookRoutes();

    // Route the request to Chat SDK
    // Chat SDK handles signature verification, event parsing, and routing
    const response = await webhookRoutes.route(request);

    logger.debug("Webhook processed", {
      statusCode: response.status,
    });

    return response;
  } catch (error) {
    logger.error("Webhook processing error", error as Error);

    // Always return 200 to prevent Teams from retrying
    // (Chat SDK will handle errors internally)
    return NextResponse.json(
      { error: "Webhook processing error" },
      { status: 200 }
    );
  }
}

/**
 * Health check for the webhook endpoint
 * Used by Teams to verify the bot is online
 */
export async function GET() {
  logger.info("Health check received");
  return NextResponse.json(
    { status: "ok", timestamp: new Date().toISOString() },
    { status: 200 }
  );
}
