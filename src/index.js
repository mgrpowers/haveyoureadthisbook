import "dotenv/config";
import { App } from "@slack/bolt";
import { recommendBook } from "./recommend.js";

const required = ["SLACK_BOT_TOKEN", "SLACK_SIGNING_SECRET", "SLACK_APP_TOKEN"];
for (const k of required) {
  if (!process.env[k]) {
    console.error(`Missing ${k}. Copy .env.example to .env and fill in Slack credentials.`);
    process.exit(1);
  }
}

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  socketMode: true,
  appToken: process.env.SLACK_APP_TOKEN,
});

function stripMention(text, botUserId) {
  if (!text || !botUserId) return text?.trim() || "";
  const re = new RegExp(`<@${botUserId}>`, "g");
  return text.replace(re, "").trim();
}

app.event("app_mention", async ({ event, client, say }) => {
  try {
    const { text, channel } = event;
    const auth = await client.auth.test();
    const botUserId = auth.user_id;
    const userMessage = stripMention(text, botUserId);

    try {
      await client.reactions.add({
        channel,
        timestamp: event.ts,
        name: "books",
      });
    } catch {
      /* optional: needs reactions:write */
    }

    const reply = await recommendBook(
      userMessage,
      process.env.OPENAI_MODEL
    );

    await say({
      thread_ts: event.thread_ts || event.ts,
      text: reply,
    });
  } catch (err) {
    console.error("app_mention error:", err);
    try {
      await say({
        thread_ts: event.thread_ts || event.ts,
        text: "I hit a snag fetching a recommendation — try again in a moment.",
      });
    } catch (_) {
      /* ignore */
    }
  }
});

// Direct messages: respond without requiring @mention
app.event("message", async ({ event, say }) => {
  if (event.subtype || event.bot_id) return;
  const isDm =
    event.channel_type === "im" ||
    (typeof event.channel === "string" && event.channel.startsWith("D"));
  if (!isDm) return;

  const text = (event.text || "").trim();
  if (!text) return;

  try {
    const reply = await recommendBook(text, process.env.OPENAI_MODEL);
    await say({ text: reply });
  } catch (err) {
    console.error("message DM error:", err);
    await say({
      text: "I couldn’t come up with a book just now — try sending your message again.",
    });
  }
});

(async () => {
  const port = Number(process.env.PORT) || 3000;
  await app.start(port);
  console.log(`Have You Read This Book is running (socket mode) on port ${port}`);
})();
