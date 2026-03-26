import { AppLayout } from "@/components/layout/AppLayout";
import { useState, useEffect } from "react";
import { Mail, MailOpen, Trash2, RefreshCw, MessageSquare } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type Message = {
  id: number;
  name: string;
  email: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

function useMessages() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BASE}/api/admin/messages`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load");
      const data = await res.json();
      setMessages(Array.isArray(data) ? data : (data.items ?? []));
    } catch {
      setError("Could not load messages.");
    } finally {
      setLoading(false);
    }
  }

  async function markRead(id: number) {
    await fetch(`${BASE}/api/admin/messages/${id}/read`, { method: "PATCH", credentials: "include" });
    setMessages(m => m.map(msg => msg.id === id ? { ...msg, isRead: true } : msg));
  }

  async function remove(id: number) {
    await fetch(`${BASE}/api/admin/messages/${id}`, { method: "DELETE", credentials: "include" });
    setMessages(m => m.filter(msg => msg.id !== id));
  }

  useEffect(() => { load(); }, []);

  return { messages, loading, error, load, markRead, remove };
}

export default function AdminMessages() {
  const { messages, loading, error, load, markRead, remove } = useMessages();
  const [selected, setSelected] = useState<Message | null>(null);

  const unread = messages.filter(m => !m.isRead).length;

  function handleOpen(msg: Message) {
    setSelected(msg);
    if (!msg.isRead) markRead(msg.id);
  }

  return (
    <AppLayout requireAdmin>
      <div className="space-y-6 pb-10">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-display font-bold mb-1 flex items-center gap-3">
              <MessageSquare className="w-8 h-8 text-primary" />
              User Messages
            </h1>
            <p className="text-muted-foreground">
              Contact form submissions from visitors.
              {unread > 0 && (
                <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-bold bg-primary/20 text-primary">
                  {unread} unread
                </span>
              )}
            </p>
          </div>
          <motion.button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-primary text-primary-foreground"
            whileTap={{ scale: 0.95 }}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </motion.button>
        </div>

        {/* Error */}
        {error && (
          <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-sm">
            {error}
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="space-y-3">
            {Array(4).fill(0).map((_, i) => (
              <div key={i} className="h-20 bg-card rounded-2xl animate-pulse border border-border" />
            ))}
          </div>
        )}

        {/* Empty */}
        {!loading && messages.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center text-muted-foreground">
            <MailOpen className="w-12 h-12 mb-4 opacity-30" />
            <p className="font-medium">No messages yet.</p>
            <p className="text-sm">When users submit the contact form, their messages appear here.</p>
          </div>
        )}

        {/* Two-panel layout */}
        {!loading && messages.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 h-[640px]">
            {/* List */}
            <div className="lg:col-span-2 overflow-y-auto rounded-2xl border border-border bg-card/40 divide-y divide-border/50">
              <AnimatePresence>
                {messages.map(msg => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => handleOpen(msg)}
                    className={`flex items-start gap-3 p-4 cursor-pointer transition-colors ${
                      selected?.id === msg.id ? "bg-primary/8" : "hover:bg-secondary/40"
                    }`}
                  >
                    <div className={`mt-1 shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                      msg.isRead ? "bg-muted/40" : "bg-primary/20"
                    }`}>
                      {msg.isRead
                        ? <MailOpen className="w-4 h-4 text-muted-foreground" />
                        : <Mail className="w-4 h-4 text-primary" />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-sm truncate ${msg.isRead ? "font-medium" : "font-bold"}`}>
                          {msg.name}
                        </p>
                        {!msg.isRead && (
                          <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{msg.email}</p>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{msg.message}</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Detail pane */}
            <div className="lg:col-span-3 rounded-2xl border border-border bg-card/40 overflow-hidden">
              <AnimatePresence mode="wait">
                {selected ? (
                  <motion.div
                    key={selected.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.22 }}
                    className="h-full flex flex-col p-6"
                  >
                    {/* Detail header */}
                    <div className="flex items-start justify-between mb-6">
                      <div>
                        <h2 className="text-xl font-bold">{selected.name}</h2>
                        <a
                          href={`mailto:${selected.email}`}
                          className="text-sm text-primary hover:underline"
                        >
                          {selected.email}
                        </a>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(selected.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <motion.button
                        onClick={() => { remove(selected.id); setSelected(null); }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-destructive bg-destructive/10 border border-destructive/20 hover:bg-destructive/20 transition-colors"
                        whileTap={{ scale: 0.93 }}
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </motion.button>
                    </div>

                    {/* Message body */}
                    <div
                      className="flex-1 p-5 rounded-xl overflow-y-auto text-sm leading-relaxed whitespace-pre-wrap"
                      style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
                    >
                      {selected.message}
                    </div>

                    {/* Quick reply link */}
                    <a
                      href={`mailto:${selected.email}?subject=Re: Your WinWi message`}
                      className="mt-4 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-primary-foreground"
                      style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)", boxShadow: "0 0 20px rgba(34,197,94,0.25)" }}
                    >
                      <Mail className="w-4 h-4" /> Reply via Email
                    </a>
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="h-full flex flex-col items-center justify-center text-center text-muted-foreground p-8"
                  >
                    <Mail className="w-14 h-14 mb-4 opacity-20" />
                    <p className="font-medium">Select a message to read it</p>
                    <p className="text-sm mt-1">Click any message on the left to view its full contents.</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
