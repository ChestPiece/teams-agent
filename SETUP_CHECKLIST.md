# Teams AI Agent - Setup Checklist

Complete this checklist to deploy your Teams AI Agent.

## Phase 1: Prerequisites ✅

- [ ] Node.js v18+ installed locally
- [ ] Git installed and configured
- [ ] Microsoft Teams workspace access
- [ ] Vercel account created
- [ ] OpenAI API access (GPT-4 model)
- [ ] Supabase account created

## Phase 2: Supabase Setup 🗄️

### Create Supabase Project
- [ ] Go to [supabase.com](https://supabase.com)
- [ ] Click "New Project"
- [ ] Select your organization and PostgreSQL database region
- [ ] Set a strong database password
- [ ] Wait for database to initialize (3-5 minutes)

### Get API Keys
- [ ] Open project dashboard
- [ ] Go to **Settings → API**
- [ ] Copy `Project URL` (save as `NEXT_PUBLIC_SUPABASE_URL`)
- [ ] Copy `anon public` key (save as `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
- [ ] Copy `service_role` key (save as `SUPABASE_SERVICE_ROLE_KEY`)
- [ ] Store all keys securely

### Create Database Schema
- [ ] Go to **SQL Editor** in Supabase
- [ ] Create a new query
- [ ] Copy all SQL from `lib/supabase/schema.ts`
- [ ] Run the SQL query
- [ ] Verify tables are created in **Table Editor**:
  - [ ] `teams_conversations` exists
  - [ ] `chat_subscriptions` exists
  - [ ] `chat_locks` exists
  - [ ] `chat_cache` exists

### Configure Row Level Security (RLS)
- [ ] Go to **Authentication → Policies**
- [ ] For each table, disable RLS (or configure policies if needed)
- [ ] This allows the service role to manage state

## Phase 3: Microsoft Teams Bot Setup 🤖

### Register Bot in Azure
- [ ] Go to [Azure Portal](https://portal.azure.com)
- [ ] Search for "Bot Channels Registration"
- [ ] Click "Create"
- [ ] Fill in form:
  - [ ] Bot handle (unique name)
  - [ ] Subscription (select yours)
  - [ ] Resource group (create or select)
  - [ ] Location (select closest)
- [ ] Click "Create"

### Get Bot Credentials
- [ ] Open the bot in Azure Portal
- [ ] Go to **Configuration**
- [ ] Copy `Microsoft App ID` (save as `TEAMS_BOT_APP_ID`)
- [ ] Click "Manage" next to app ID
- [ ] Go to **Certificates & secrets**
- [ ] Create new Client Secret
- [ ] Copy the value (save as `TEAMS_BOT_APP_PASSWORD`)
- [ ] Get signing secret (save as `TEAMS_SIGNING_SECRET`)

### Configure Messaging Endpoint
- [ ] In bot configuration, find "Messaging endpoint"
- [ ] You'll set this after deploying to Vercel
- [ ] For now, use: `https://your-vercel-url.vercel.app/api/webhooks/teams`

## Phase 4: OpenAI Setup 🧠

- [ ] Go to [platform.openai.com](https://platform.openai.com)
- [ ] Go to **API Keys**
- [ ] Create a new API key
- [ ] Copy it (save as `OPENAI_API_KEY`)
- [ ] Verify your account has GPT-4 access

## Phase 5: Local Setup 💻

### Clone and Install
- [ ] Navigate to project directory
- [ ] Run `npm install`
- [ ] Wait for all dependencies to install

### Configure Environment
- [ ] Copy `.env.example` to `.env.local`
- [ ] Edit `.env.local` and fill in:
  - [ ] `TEAMS_BOT_APP_ID`
  - [ ] `TEAMS_BOT_APP_PASSWORD`
  - [ ] `TEAMS_SIGNING_SECRET`
  - [ ] `NEXT_PUBLIC_SUPABASE_URL`
  - [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - [ ] `SUPABASE_SERVICE_ROLE_KEY`
  - [ ] `OPENAI_API_KEY`
  - [ ] `NEXT_PUBLIC_APP_URL` (http://localhost:3000)

### Test Locally
- [ ] Run `npm run dev`
- [ ] Open [http://localhost:3000](http://localhost:3000)
- [ ] Verify home page loads with "✅ Bot is running" message

## Phase 6: Local Teams Testing 🧪

### Setup ngrok tunnel
- [ ] Download [ngrok](https://ngrok.com)
- [ ] Run: `ngrok http 3000`
- [ ] Copy the HTTPS URL (e.g., `https://xyz123.ngrok.io`)

### Update Bot Configuration
- [ ] Go to Azure Bot in Azure Portal
- [ ] Edit **Configuration**
- [ ] Set Messaging endpoint to: `https://xyz123.ngrok.io/api/webhooks/teams`
- [ ] Save

### Test in Teams
- [ ] Open Teams
- [ ] Go to a channel
- [ ] Type: `@YourBotName hello`
- [ ] Bot should respond with a greeting
- [ ] Check Supabase:
  - [ ] `teams_conversations` table has new entry
  - [ ] Message and response are stored

## Phase 7: Deployment to Vercel 🚀

### Build for Production
- [ ] Run `npm run build`
- [ ] Verify build completes without errors

### Deploy to Vercel
- [ ] Run `npm install -g vercel`
- [ ] Run `vercel deploy`
- [ ] Select your project
- [ ] Add environment variables when prompted:
  - [ ] All variables from `.env.local`
- [ ] Copy the production URL (e.g., `https://teams-agent.vercel.app`)

### Update Teams Bot
- [ ] Go to Azure Bot configuration
- [ ] Update Messaging endpoint to: `https://teams-agent.vercel.app/api/webhooks/teams`
- [ ] Save

### Test in Teams Production
- [ ] In Teams, mention bot: `@YourBotName what is 2+2?`
- [ ] Bot should respond
- [ ] Response timing should be ~2-3 seconds

## Phase 8: Verification ✅

### Bot Functionality
- [ ] [ ] Bot responds to @mentions
- [ ] [ ] Response appears within 3 seconds
- [ ] [ ] AI responses make sense
- [ ] [ ] Multi-turn conversations work

### Database
- [ ] [ ] Conversations stored in Supabase
- [ ] [ ] Conversation history is retrievable
- [ ] [ ] Thread subscriptions are managed
- [ ] [ ] Locks are acquired and released

### Error Handling
- [ ] [ ] Invalid input shows error message
- [ ] [ ] Network issues are handled gracefully
- [ ] [ ] OpenAI errors are caught
- [ ] [ ] Supabase errors are logged

### Monitoring
- [ ] [ ] Check Vercel function logs for errors
- [ ] [ ] Monitor Supabase database queries
- [ ] [ ] Track OpenAI API usage

## Phase 9: Optimization 🎯

### Performance
- [ ] [ ] Response time is < 3 seconds
- [ ] [ ] Database queries are efficient
- [ ] [ ] Check Vercel cold start times

### Security
- [ ] [ ] No secrets in git commits
- [ ] [ ] All API keys in environment variables
- [ ] [ ] Supabase RLS policies verified
- [ ] [ ] HTTPS everywhere

### Monitoring
- [ ] [ ] Set up error tracking (e.g., Sentry)
- [ ] [ ] Monitor OpenAI costs
- [ ] [ ] Check Supabase resource usage

## Phase 10: Post-Deployment 📈

### Documentation
- [ ] [ ] Invite team members to try bot
- [ ] [ ] Share usage instructions
- [ ] [ ] Document any custom configurations

### Maintenance
- [ ] [ ] Monitor bot regularly
- [ ] [ ] Review error logs weekly
- [ ] [ ] Update dependencies monthly
- [ ] [ ] Plan V2 features

### Future Enhancements
- [ ] [ ] Plan pattern-matching feature
- [ ] [ ] Design slash commands
- [ ] [ ] Plan user preferences
- [ ] [ ] Consider additional integrations

---

## Troubleshooting Quick Links

If something doesn't work:

1. **Bot not responding**
   - Check webhook URL is correct in Azure
   - Verify environment variables are set
   - Check Vercel function logs

2. **Supabase errors**
   - Verify database tables exist
   - Check RLS policies
   - Confirm API keys are correct

3. **OpenAI errors**
   - Check API key is valid
   - Verify GPT-4 access
   - Check API quota

4. **Deployment fails**
   - Verify all dependencies install locally
   - Check TypeScript compilation
   - Review Vercel build logs

---

## Completion

When all phases are complete, your Teams AI Agent is:
✅ Deployed on Vercel
✅ Connected to Teams
✅ Using Supabase for persistence
✅ Powered by OpenAI GPT-4
✅ Ready for production use

**Congratulations!** 🎉

Your Teams AI Agent is live and ready to assist your team.

For support, refer to:
- README.md - Project documentation
- FILE_REFERENCE.md - Code organization guide
- Official docs: [Chat SDK](https://chat-sdk.dev), [Supabase](https://supabase.com/docs), [OpenAI](https://platform.openai.com/docs)
