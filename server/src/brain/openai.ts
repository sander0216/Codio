import type { DjResponse } from "../types.js";

export async function askOpenAI(
  systemPrompt: string,
  userMessage: string,
): Promise<DjResponse> {
  const apiKey = process.env.OPENAI_API_KEY;
  const baseUrl = (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(
    /\/$/,
    "",
  );
  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not set");
  }

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.8,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI error ${res.status}: ${err}`);
  }

  const data = (await res.json()) as {
    choices: { message: { content: string } }[];
  };
  const raw = data.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(raw) as DjResponse;
  if (!parsed.say || !Array.isArray(parsed.play)) {
    throw new Error(`Invalid DJ JSON from model: ${raw.slice(0, 200)}`);
  }
  parsed.play = parsed.play.map((p) =>
    typeof p === "string" ? { query: p, intro: parsed.reason ?? "" } : p,
  );
  for (const p of parsed.play) {
    if ("query" in p && !p.intro?.trim()) {
      p.intro = parsed.reason ?? "接下来这首，适合此刻的你。";
    }
  }
  return parsed;
}
