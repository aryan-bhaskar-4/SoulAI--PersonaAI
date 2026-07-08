import { Link, useNavigate, useParams } from "react-router-dom";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowUp,
  Copy,
  Menu,
  MessageSquare,
  Paperclip,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { PERSONAS, getPersona } from "@/lib/personas";
import { PersonaAvatar } from "@/components/site/persona-avatar";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/chat/markdown";
import { TypingIndicator } from "@/components/chat/typing";
import {
  type Conversation,
  loadAll,
  newConversationId,
  remove as removeConv,
  titleFromMessages,
  upsert,
} from "@/lib/chat-history";
import { cn } from "@/lib/utils";

// Simple message type
type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export default function ChatWorkspace() {
  const { personaId } = useParams<{ personaId: string }>();
  const navigate = useNavigate();
  const persona = getPersona(personaId);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [convId, setConvId] = useState<string>(() => newConversationId());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const messagesRef = useRef(messages); // Ref for stable access
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [input, setInput] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState<"idle" | "streaming">("idle");
  const [error, setError] = useState<string | null>(null);
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  // Sync ref with state
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Load stored conversations
  useEffect(() => {
    setConversations(loadAll());
  }, []);

  // Persist on message change
  useEffect(() => {
    if (messages.length === 0) return;
    // Convert our ChatMessage to Conversation's expected format (UIMessage compatible)
    const convMessages = messages.map(m => ({
      id: m.id,
      role: m.role,
      parts: [{ type: "text" as const, text: m.content }],
    }));
    const conv: Conversation = {
      id: convId,
      personaId,
      title: titleFromMessages(convMessages as any),
      updatedAt: Date.now(),
      messages: convMessages as any,
    };
    upsert(conv);
    setConversations(loadAll());
  }, [messages, convId, personaId]);

  // Auto-scroll while streaming
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  const isBusy = status === "streaming";

  const handleSend = useCallback(
    async (text: string) => {
      const t = text.trim();
      if (!t || isBusy) return;
      setInput("");
      setError(null);

      // Add user message
      const userMessage: ChatMessage = {
        id: Date.now().toString(),
        role: "user",
        content: t,
      };
      // Add placeholder assistant message
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "",
      };
      setMessages(prev => [...prev, userMessage, assistantMessage]);

      const controller = new AbortController();
      setAbortController(controller);
      setStatus("streaming");

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            personaId,
            messages: [...messagesRef.current, userMessage].map(m => ({
              id: m.id,
              role: m.role,
              content: m.content,
            })),
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(errorText || "Failed to send message");
        }

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();

        if (reader) {
          let done = false;
          while (!done) {
            const { value, done: doneReading } = await reader.read();
            done = doneReading;
            if (value) {
              const chunk = decoder.decode(value, { stream: true });
              // Update assistant message
              setMessages(prev => {
                const lastIndex = prev.length - 1;
                const lastMessage = prev[lastIndex];
                return [
                  ...prev.slice(0, lastIndex),
                  {
                    ...lastMessage,
                    content: lastMessage.content + chunk,
                  },
                ];
              });
            }
          }
        }
      } catch (err: any) {
        console.error("Frontend chat error:", err);
        if (err.name !== "AbortError") {
          setError(err.message || "Something went wrong. Please try again.");
        }
      } finally {
        setStatus("idle");
        setAbortController(null);
      }
    },
    [isBusy, personaId],
  );

  const startNewChat = useCallback(() => {
    setConvId(newConversationId());
    setMessages([]);
    setSidebarOpen(false);
  }, []);

  const openConversation = useCallback(
    (conv: Conversation) => {
      if (conv.personaId !== personaId) {
        // switch persona route
        navigate(`/chat/${conv.personaId}`);
      }
      setConvId(conv.id);
      // Convert conversation messages to ChatMessage
      const convMsgs: ChatMessage[] = (conv.messages as any[]).map(m => ({
        id: m.id,
        role: m.role,
        content: (m.parts || []).map((p: any) => p.text || "").join(""),
      }));
      setMessages(convMsgs);
      setSidebarOpen(false);
    },
    [personaId, navigate],
  );

  const deleteConversation = useCallback(
    (id: string) => {
      removeConv(id);
      setConversations(loadAll());
      if (id === convId) startNewChat();
    },
    [convId, startNewChat],
  );

  // Auto-grow textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 220)}px`;
  }, [input]);

  if (!persona) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-muted-foreground">Persona not found.</p>
          <Button asChild className="mt-4"><Link to="/personas">Browse personas</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      {/* Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            className="fixed inset-0 z-40 bg-black/60 md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-border/60 bg-sidebar transition-transform duration-200 md:relative md:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-primary">
              <Sparkles className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-sm font-semibold">Soul AI</span>
          </Link>
          <button
            className="rounded-md p-1 text-muted-foreground hover:bg-muted md:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-3 pt-3">
          <Button onClick={startNewChat} className="w-full justify-start gap-2 bg-gradient-primary text-white hover:opacity-90">
            <Plus className="h-4 w-4" /> New chat
          </Button>
        </div>

        <div className="mt-5 px-3 text-xs uppercase tracking-wider text-muted-foreground">Personas</div>
        <div className="mt-2 space-y-1 px-2">
          {PERSONAS.map((p) => (
            <Link
              key={p.id}
              to={`/chat/${p.id}`}
              onClick={() => {
                if (p.id !== personaId) {
                  setConvId(newConversationId());
                  setMessages([]);
                }
                setSidebarOpen(false);
              }}
              className={cn(
                "flex items-center gap-3 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-sidebar-accent",
                p.id === personaId && "bg-sidebar-accent",
              )}
            >
              <PersonaAvatar persona={p} size={28} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{p.name}</div>
                <div className="truncate text-[11px] text-muted-foreground">{p.role}</div>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between px-3 text-xs uppercase tracking-wider text-muted-foreground">
          <span>Recent chats</span>
        </div>
        <div className="mt-2 flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
          {conversations.length === 0 ? (
            <p className="px-2 py-3 text-xs text-muted-foreground">No conversations yet.</p>
          ) : (
            conversations.map((c) => {
              const p = getPersona(c.personaId);
              return (
                <div key={c.id} className="group flex items-center gap-1">
                  <button
                    onClick={() => openConversation(c)}
                    className={cn(
                      "flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-sidebar-accent",
                      c.id === convId && "bg-sidebar-accent",
                    )}
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate">{c.title}</div>
                      {p && (
                        <div className="truncate text-[11px] text-muted-foreground">{p.name}</div>
                      )}
                    </div>
                  </button>
                  <button
                    onClick={() => deleteConversation(c.id)}
                    className="rounded p-1.5 text-muted-foreground opacity-0 transition hover:bg-destructive/20 hover:text-destructive group-hover:opacity-100"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="border-t border-border/60 p-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            Guest mode • saved locally
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="flex items-center justify-between border-b border-border/60 bg-background/70 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-3">
            <button
              className="rounded-md p-2 text-muted-foreground hover:bg-muted md:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <PersonaAvatar persona={persona} size={38} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{persona.name}</span>
                <span className="hidden items-center gap-1 rounded-full border border-border/60 px-2 py-0.5 text-[10px] text-muted-foreground sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Online
                </span>
              </div>
              <div className="truncate text-xs text-muted-foreground">{persona.role}</div>
            </div>
          </div>
          <div className="hidden items-center gap-2 sm:flex">
            <span className="rounded-md border border-border/60 bg-card/60 px-2 py-1 font-mono text-[10px] text-muted-foreground">
              gemini-2.5-flash
            </span>
            <Button size="sm" variant="ghost" onClick={startNewChat}>
              <Plus className="mr-1 h-4 w-4" /> New chat
            </Button>
          </div>
        </header>

        {/* Messages */}
        <div ref={listRef} className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <EmptyState
              personaName={persona.name}
              tagline={persona.tagline}
              gradient={persona.gradient}
              suggestions={persona.suggestedPrompts}
              onPick={handleSend}
            />
          ) : (
            <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
              {messages.map((m, i) => (
                <MessageBubble
                  key={m.id}
                  message={m}
                  personaObj={persona}
                  onRegenerate={
                    i === messages.length - 1 && m.role === "assistant" && !isBusy
                      ? () => handleSend(messages.slice(-2, -1)[0]?.content || "")
                      : undefined
                  }
                />
              ))}
              {status === "streaming" && <TypingIndicator persona={persona} />}
              {error && (
                <div className="mx-4 my-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  {error}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="border-t border-border/60 bg-background/80 backdrop-blur">
          <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6">
            <div className="glass flex items-end gap-2 rounded-2xl p-2 shadow-lg">
              <button
                type="button"
                className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted"
                aria-label="Attach (coming soon)"
                title="Attachments coming soon"
              >
                <Paperclip className="h-4 w-4" />
              </button>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend(input);
                  }
                }}
                rows={1}
                placeholder={`Ask ${persona.name} anything…`}
                className="max-h-[220px] min-h-[44px] flex-1 resize-none bg-transparent px-2 py-2.5 text-[15px] outline-none placeholder:text-muted-foreground"
              />
              {isBusy ? (
                <Button
                  onClick={() => abortController?.abort()}
                  size="icon"
                  className="h-10 w-10 shrink-0 rounded-xl bg-destructive text-destructive-foreground hover:opacity-90"
                  aria-label="Stop generating"
                >
                  <Square className="h-4 w-4 fill-current" />
                </Button>
              ) : (
                <Button
                  onClick={() => handleSend(input)}
                  disabled={!input.trim()}
                  size="icon"
                  className="h-10 w-10 shrink-0 rounded-xl bg-gradient-primary text-white hover:opacity-90 disabled:opacity-40"
                  aria-label="Send message"
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
              )}
            </div>
            <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-muted-foreground">
              <span>Enter to send • Shift+Enter for new line</span>
              <span>AI persona — responses may not reflect the real person.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({
  personaName,
  tagline,
  gradient,
  suggestions,
  onPick,
}: {
  personaName: string;
  tagline: string;
  gradient: string;
  suggestions: string[];
  onPick: (s: string) => void;
}) {
  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center px-4 py-12 text-center sm:px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl text-3xl font-bold text-white shadow-2xl"
        style={{ background: gradient }}
      >
        <Sparkles className="h-8 w-8" />
      </motion.div>
      <h1 className="text-3xl font-semibold tracking-tight">Chat with {personaName}</h1>
      <p className="mt-2 text-muted-foreground">{tagline}</p>
      <div className="mt-8 grid w-full gap-2 sm:grid-cols-2">
        {suggestions.map((s, i) => (
          <motion.button
            key={s}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i }}
            onClick={() => onPick(s)}
            className="rounded-2xl border border-border/60 bg-card p-4 text-left text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            {s}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

function MessageBubble({
  message,
  personaObj,
  onRegenerate,
}: {
  message: ChatMessage;
  personaObj: ReturnType<typeof getPersona>;
  onRegenerate?: () => void;
}) {
  const isUser = message.role === "user";
  const text = message.content;

  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={cn("group flex gap-3 py-4", isUser ? "flex-row-reverse" : "flex-row")}
    >
      <div className="shrink-0">
        {isUser ? (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
            You
          </div>
        ) : personaObj ? (
          <PersonaAvatar persona={personaObj} size={32} />
        ) : null}
      </div>
      <div className={cn("min-w-0 max-w-[85%]", isUser && "text-right")}>
        <div
          className={cn(
            "inline-block rounded-2xl px-4 py-3 text-left",
            isUser
              ? "rounded-br-sm bg-primary text-primary-foreground"
              : "rounded-bl-sm bg-card/70",
          )}
        >
          {isUser ? (
            <div className="whitespace-pre-wrap text-[15px] leading-relaxed">{text}</div>
          ) : (
            <Markdown content={text} />
          )}
        </div>
        {!isUser && text.length > 0 && (
          <div className="mt-1.5 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              onClick={copy}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Copy className="h-3 w-3" /> {copied ? "Copied" : "Copy"}
            </button>
            {onRegenerate && (
              <button
                onClick={onRegenerate}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <RotateCcw className="h-3 w-3" /> Regenerate
              </button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}