export default function Home() {
  return (
    <main style={{ padding: "40px", fontFamily: "system-ui, sans-serif" }}>
      <h1>Teams AI Agent</h1>
      <p>
        This is the backend API for the Teams AI Assistant bot. The bot is ready
        to receive webhooks from Microsoft Teams.
      </p>

      <h2>Webhook Endpoint</h2>
      <p>
        POST <code>/api/webhooks/teams</code>
      </p>

      <h2>Status</h2>
      <p>✅ Bot is running and ready to receive Events</p>

      <h2>Configuration</h2>
      <p>Make sure the following environment variables are set:</p>
      <ul>
        <li>TEAMS_BOT_APP_ID</li>
        <li>TEAMS_BOT_APP_PASSWORD</li>
        <li>TEAMS_SIGNING_SECRET</li>
        <li>SUPABASE_URL and keys</li>
        <li>OPENAI_API_KEY</li>
      </ul>

      <h2>Documentation</h2>
      <p>
        For setup instructions, see the README.md in the project root.
      </p>
    </main>
  );
}
