# Have You Read This Book

A Slack bot that replies to messages with a single book recommendation, phrased in a conversational way (“that reminds me of…”, “have you read…”, and similar). It uses [Socket Mode](https://api.slack.com/apis/connections/socket) so you can run it locally without a public URL.

## Requirements

- [Node.js](https://nodejs.org/) 18 or newer
- A [Slack app](https://api.slack.com/apps) with Socket Mode enabled
- Optional: an [OpenAI API](https://platform.openai.com/) key for recommendations tailored to each message

## Slack app setup

1. Create an app at [https://api.slack.com/apps](https://api.slack.com/apps).
2. Under **Socket Mode**, turn it on and create an **App-Level Token** with the `connections:write` scope. This value is `SLACK_APP_TOKEN` (`xapp-…`).
3. Under **OAuth & Permissions**, add these **Bot Token Scopes**:
   - `app_mentions:read`
   - `chat:write`
   - `im:history`
   - `reactions:write` (optional; the bot adds a :books: reaction on mentions if this scope is present)
4. Install the app to your workspace and copy the **Bot User OAuth Token** (`xoxb-…`) as `SLACK_BOT_TOKEN`.
5. Under **Basic Information**, copy the **Signing Secret** as `SLACK_SIGNING_SECRET`.
6. Under **Event Subscriptions**, enable events and subscribe to:
   - `app_mention` (mentions in channels)
   - `message` (for direct messages; the code only responds when the message is a DM)
7. Invite the bot to channels where you want to use `@mentions`.

## Configuration

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

| Variable | Description |
|----------|-------------|
| `SLACK_BOT_TOKEN` | Bot token (`xoxb-…`) |
| `SLACK_SIGNING_SECRET` | Signing secret from the app settings |
| `SLACK_APP_TOKEN` | App-level token for Socket Mode (`xapp-…`) |
| `OPENAI_API_KEY` | Optional; if set, recommendations are generated from the user’s message |
| `OPENAI_MODEL` | Optional; defaults to `gpt-4o-mini` |

Without `OPENAI_API_KEY`, the bot uses a small built-in list of books and still varies the wording.

## Run

```bash
npm install
npm start
```

For development with auto-restart on file changes:

```bash
npm run dev
```

## Usage

- **Channels:** Mention the bot (`@YourBot …`). The bot replies in the **thread** with one book suggestion.
- **Direct messages:** Message the bot without a mention; it replies with a recommendation.

## Project layout

- `src/index.js` — Slack Bolt app (Socket Mode), `app_mention` and DM `message` handlers
- `src/recommend.js` — Book recommendation logic, opener phrases, OpenAI or fallback
