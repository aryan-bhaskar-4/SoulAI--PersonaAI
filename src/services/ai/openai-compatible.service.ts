import OpenAI from "openai";

const DEFAULT_MODEL = "gpt-4o-mini";

export async function* generateWithOpenAICompatible({
  systemPrompt,
  messages,
  model = DEFAULT_MODEL,
  apiKey,
  baseURL,
}: {
  systemPrompt: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  model?: string;
  apiKey: string;
  baseURL: string;
}): AsyncGenerator<string, void, unknown> {
  const client = new OpenAI({
    apiKey,
    baseURL,
  });

  const stream = await client.chat.completions.create({
    model,
    messages: [
      { role: "system", content: systemPrompt },
      ...messages,
    ],
    stream: true,
  });

  for await (const chunk of stream) {
    if (chunk.choices[0]?.delta?.content) {
      yield chunk.choices[0].delta.content;
    }
  }
}
