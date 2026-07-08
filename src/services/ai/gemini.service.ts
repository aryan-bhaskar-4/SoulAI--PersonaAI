import { GoogleGenerativeAI, Content } from "@google/generative-ai";

const DEFAULT_MODEL = "gemini-2.5-flash";

export async function* generateWithGemini({
  systemPrompt,
  messages,
  model = DEFAULT_MODEL,
  apiKey,
}: {
  systemPrompt: string;
  messages: Array<{ role: "user" | "model"; content: string }>;
  model?: string;
  apiKey: string;
}): AsyncGenerator<string, void, unknown> {
  try {
    console.log("Initializing Gemini service with model:", model);
    const genAI = new GoogleGenerativeAI(apiKey);
    const geminiModel = genAI.getGenerativeModel({ model });

    // Build history
    const history: Content[] = messages.slice(0, -1).map((msg) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }],
    }));

    console.log("Starting chat with history length:", history.length);

    const chat = geminiModel.startChat({
      history,
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
    });

    const userMessage = messages[messages.length - 1].content;
    console.log("Sending user message to Gemini:", userMessage.slice(0, 50));

    const result = await chat.sendMessageStream(userMessage);

    for await (const chunk of result.stream) {
      const chunkText = chunk.text();
      if (chunkText) {
        console.log("Received chunk:", chunkText.slice(0, 50));
        yield chunkText;
      }
    }
  } catch (err) {
    console.error("Gemini service error:", err);
    throw err;
  }
}
