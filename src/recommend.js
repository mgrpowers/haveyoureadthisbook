import OpenAI from "openai";

const OPENERS = [
  (b) =>
    `That reminds me of *${b.title}* by ${b.author}. ${b.reason}`,
  (b) =>
    `Have you read *${b.title}*? I think it would help — ${b.reason}`,
  (b) =>
    `Something about what you said makes me think of *${b.title}* (${b.author}). ${b.reason}`,
  (b) =>
    `If you're working through that, *${b.title}* by ${b.author} might resonate. ${b.reason}`,
  (b) =>
    `This might be off the shelf, but *${b.title}* comes to mind — ${b.reason}`,
];

function pickOpener(book, seed) {
  const idx = seed % OPENERS.length;
  return OPENERS[idx](book);
}

function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Fallback when no API key: suggest a well-known book with a generic but warm tie-in.
 */
export function fallbackRecommendation(userText) {
  const snippets = [
    {
      title: "The Psychology of Money",
      author: "Morgan Housel",
      reason:
        "It’s a short, humane take on how people actually behave with money and risk — useful when life feels uncertain.",
    },
    {
      title: "Nonviolent Communication",
      author: "Marshall B. Rosenberg",
      reason:
        "If any of this touches on tension with people, the frameworks here are practical without being preachy.",
    },
    {
      title: "Deep Work",
      author: "Cal Newport",
      reason:
        "When focus is the bottleneck, this book is a solid nudge toward protecting attention.",
    },
    {
      title: "The Body Keeps the Score",
      author: "Bessel van der Kolk",
      reason:
        "For stress, trauma, or feeling “stuck” in the body — heavy but clarifying.",
    },
    {
      title: "Thinking, Fast and Slow",
      author: "Daniel Kahneman",
      reason:
        "If you’re untangling decisions or bias, this is the classic map of how we actually think.",
    },
  ];
  const seed = hashString((userText || "").trim() || "haveyoureadthisbook");
  const book = snippets[seed % snippets.length];
  const opener = pickOpener(book, seed);
  return `${opener}\n\n_Set \`OPENAI_API_KEY\` for recommendations tailored to each message._`;
}

export async function recommendBook(userText, model) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return fallbackRecommendation(userText);
  }

  const client = new OpenAI({ apiKey });
  const m = model || process.env.OPENAI_MODEL || "gpt-4o-mini";

  const completion = await client.chat.completions.create({
    model: m,
    temperature: 0.7,
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "book_recommendation",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            title: { type: "string", description: "Exact book title" },
            author: { type: "string", description: "Author name(s)" },
            reason: {
              type: "string",
              description:
                "One or two sentences connecting this book to the user's message; warm, specific, no lecturing",
            },
          },
          required: ["title", "author", "reason"],
        },
      },
    },
    messages: [
      {
        role: "system",
        content: `You suggest exactly one real, published nonfiction or fiction book that plausibly helps with what the user is describing. Prefer widely recognized, in-print works. The "reason" must explicitly tie to their message (themes, situation, or mood). Do not recommend the same generic self-help for every prompt — match the topic. If the message is empty or nonsense, still pick a thoughtful general read and explain briefly.`,
      },
      {
        role: "user",
        content: userText.trim() || "(no text — offer one strong general recommendation)",
      },
    ],
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw) {
    return fallbackRecommendation(userText);
  }

  let book;
  try {
    book = JSON.parse(raw);
  } catch {
    return fallbackRecommendation(userText);
  }

  const variety = hashString(raw + userText);
  return pickOpener(book, variety);
}
