# Teams AI Agent

A production-ready AI Assistant bot for Microsoft Teams built with Chat SDK, Next.js, and Supabase.

## Overview

The Teams AI Agent is a serverless bot that responds to @mentions in Teams with intelligent, context-aware responses powered by OpenAI GPT-4. It uses Chat SDK for platform abstraction, Supabase for persistent state management, and deploys on Vercel.

### MVP Features

- **@Mention Handler**: Bot responds when mentioned with conversational AI
- **Conversation History**: All interactions stored in Supabase for context and audit trail
- **Distributed Architecture**: Uses Supabase PostgreSQL for state adapter (subscriptions, locks, caching)
- **Serverless**: Deploy on Vercel with zero infrastructure management

## Project Structure

```
teams-agent/
├── app/
│   ├── api/webhooks/teams/route.ts  # Teams webhook endpoint
│   ├── page.tsx                      # Home page (status)
│   └── layout.tsx                    # Root layout
├── lib/
│   ├── bot/
│   │   ├── chat.ts                   # Chat SDK initialization
│   │   ├── handlers/
│   │   │   ├── mention.ts            # @mention handler logic
│   │   │   └── ai-response.ts        # OpenAI integration
│   │   └── prompts.ts                # System prompts
│   ├── supabase/
│   │   ├── client.ts                 # Supabase client
│   │   ├── state-adapter.ts          # Chat SDK state adapter
│   │   └── schema.ts                 # Database schema
│   ├── utils/
│   │   ├── errors.ts                 # Error classes
│   │   └── logger.ts                 # Logging utility
│   └── types/index.ts                # TypeScript types
├── .env.example                      # Environment variables template
├── package.json
├── tsconfig.json
└── README.md
```

## Prerequisites

- Microsoft Teams workspace
- Supabase project (free tier available)
- OpenAI API access (GPT-4)
- Node.js v18+
- Vercel account (for deployment)

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Supabase

1. Create a Supabase project
2. Run SQL from `lib/supabase/schema.ts` in Supabase SQL Editor
3. Get your project URL and API keys

### 3. Configure Environment

```bash
cp .env.example .env.local
# Edit .env.local with your credentials
```

### 4. Register Teams Bot

1. Go to Azure Portal and create Bot Channels Registration
2. Get App ID and App Password
3. Add webhook: `https://your-vercel-url/api/webhooks/teams`

### 5. Run Locally

```bash
npm run dev
```

For Teams testing, use ngrok:
```bash
ngrok http 3000
```

### 6. Deploy

```bash
vercel deploy
```

Update Teams webhook to your Vercel URL.

## Usage

In Teams, mention the bot:
```
@YourBotName What's the latest news?
```

The bot will respond with an AI-generated answer and store the conversation.

## Architecture

- **Chat SDK**: Platform abstraction layer
- **Teams Adapter**: Microsoft Teams integration
- **Supabase**: PostgreSQL state management
- **OpenAI**: GPT-4 AI engine
- **Next.js**: Serverless API on Vercel

## Features

### Core
- @mention handler with streaming responses
- Conversation history in Supabase
- Distributed locks for concurrent safety
- Thread subscriptions for state management
- Comprehensive error handling and logging

### Future (V2+)
- Pattern-based keyword matching
- Slash commands (/ask, /summarize)
- User preferences
-Third-party integrations

## Commands

```bash
npm run dev      # Development server
npm run build    # Build for production
npm start        # Start production server
npm run lint     # Run linter
```

## Environment Variables

See `.env.example` for all required variables:
- Teams bot credentials
- Supabase URLs and keys
- OpenAI API key

## Documentation

- [Chat SDK Docs](https://chat-sdk.dev)
- [Supabase Docs](https://supabase.com/docs)
- [OpenAI Docs](https://platform.openai.com/docs)
- [Next.js Docs](https://nextjs.org/docs)

## License

MIT
