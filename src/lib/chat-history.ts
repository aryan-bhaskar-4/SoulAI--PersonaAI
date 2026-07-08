import type { UIMessage } from "ai";

export type Conversation = {
  id: string;
  personaId: string;
  title: string;
  updatedAt: number;
  messages: UIMessage[];
};

const KEY = "soul-ai:conversations:v1";
const LEGACY_KEY = "persona-ai:conversations:v1";

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

function migrateLegacyStorage() {
  if (typeof window === "undefined") return;
  if (localStorage.getItem(KEY)) return;
  const legacy = localStorage.getItem(LEGACY_KEY);
  if (legacy) {
    localStorage.setItem(KEY, legacy);
    localStorage.removeItem(LEGACY_KEY);
  }
}

export function loadAll(): Conversation[] {
  if (typeof window === "undefined") return [];
  migrateLegacyStorage();
  return safeParse<Conversation[]>(localStorage.getItem(KEY), []);
}

export function saveAll(conversations: Conversation[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(conversations));
}

export function upsert(conv: Conversation) {
  const all = loadAll();
  const i = all.findIndex((c) => c.id === conv.id);
  if (i >= 0) all[i] = conv;
  else all.unshift(conv);
  all.sort((a, b) => b.updatedAt - a.updatedAt);
  saveAll(all.slice(0, 100));
}

export function remove(id: string) {
  saveAll(loadAll().filter((c) => c.id !== id));
}

export function newConversationId() {
  return `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function titleFromMessages(messages: UIMessage[]): string {
  const firstUser = messages.find((m) => m.role === "user");
  if (!firstUser) return "New chat";
  const text = (firstUser.parts ?? [])
    .map((p) => (p.type === "text" ? p.text : ""))
    .join(" ")
    .trim();
  return text.slice(0, 48) || "New chat";
}