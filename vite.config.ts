import { defineConfig, type Plugin } from "vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { getPersona } from "./src/lib/personas";
import { generateWithGemini, generateWithOpenAICompatible } from "./src/services/ai";
import dotenv from "dotenv";
dotenv.config();

type ChatBody = {
  messages?: Array<{ id: string; role: string; content: string }>;
  personaId?: string;
};

// Vite plugin to handle /api/chat route
const apiPlugin: Plugin = {
  name: "api-handler",
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (req.url === "/api/chat" && req.method === "POST") {
        let body = "";
        req.on("data", (chunk) => (body += chunk));
        req.on("end", async () => {
          try {
            const parsedBody = JSON.parse(body) as ChatBody;
            const messages = parsedBody.messages;
            const personaId = parsedBody.personaId ?? "piyush";

            if (!Array.isArray(messages)) {
              res.writeHead(400, { "Content-Type": "text/plain" });
              res.end("messages required");
              return;
            }

            const persona = getPersona(personaId);
            if (!persona) {
              res.writeHead(400, { "Content-Type": "text/plain" });
              res.end("unknown persona");
              return;
            }

            // Check which provider to use
            const googleApiKey = process.env.GOOGLE_API_KEY;
            const openaiCompatibleApiKey = process.env.OPENAI_COMPATIBLE_API_KEY;
            const openaiCompatibleBaseUrl = process.env.OPENAI_COMPATIBLE_BASE_URL || "https://api.openai.com/v1";
            const openaiCompatibleModel = process.env.OPENAI_COMPATIBLE_MODEL || "gpt-4o-mini";
            const googleModel = process.env.GOOGLE_MODEL || "gemini-2.5-flash";

            console.log("Google API Key present:", !!googleApiKey);
            console.log("OpenAI Compatible API Key present:", !!openaiCompatibleApiKey);
            console.log("All env vars:", Object.keys(process.env).filter(k => k.startsWith("GOOGLE") || k.startsWith("OPENAI")));

            if (!googleApiKey && !openaiCompatibleApiKey) {
              res.writeHead(500, { "Content-Type": "text/plain" });
              res.end("Missing GOOGLE_API_KEY or OPENAI_COMPATIBLE_API_KEY");
              return;
            }

            // Convert messages to the right format
            const formattedMessages = messages.map((msg) => {
              if (msg.role === "assistant") {
                return { role: "model" as const, content: msg.content };
              }
              return { role: "user" as const, content: msg.content };
            });

            // Choose provider first (so we catch errors before setting headers)
            let streamGenerator: AsyncGenerator<string>;
            if (googleApiKey) {
              streamGenerator = generateWithGemini({
                systemPrompt: persona.systemPrompt,
                messages: formattedMessages,
                model: googleModel,
                apiKey: googleApiKey,
              });
            } else {
              // OpenAI compatible
              streamGenerator = generateWithOpenAICompatible({
                systemPrompt: persona.systemPrompt,
                messages: formattedMessages.map((msg) => ({
                  role: msg.role === "model" ? "assistant" : "user",
                  content: msg.content,
                })),
                model: openaiCompatibleModel,
                apiKey: openaiCompatibleApiKey!,
                baseURL: openaiCompatibleBaseUrl,
              });
            }

            // Set headers for streaming
            res.writeHead(200, {
              "Content-Type": "text/plain",
              "Cache-Control": "no-cache",
              Connection: "close",
            });

            // Stream the response
            for await (const chunk of streamGenerator) {
              res.write(chunk);
              // Flush to ensure chunk is sent immediately
              if (typeof res.flush === "function") {
                res.flush();
              }
            }
            res.end();
          } catch (err) {
            console.error("chat error", err);
            // Check if headers are already sent
            if (!res.headersSent) {
              res.writeHead(500, { "Content-Type": "text/plain" });
            }
            res.end(`AI gateway error: ${err instanceof Error ? err.message : String(err)}`);
          }
        });
      } else {
        next();
      }
    });
  },
};

export default defineConfig({
  plugins: [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    viteReact(),
    apiPlugin,
  ],
  resolve: {
    alias: {
      "@": `${process.cwd()}/src`,
    },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
  css: {
    transformer: "lightningcss",
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
    ],
    ignoreOutdatedRequests: true,
  },
});
