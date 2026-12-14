"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormTextarea } from "@/components/ui/form-field";
import { apiMessage, requestApi } from "@/lib/api-client";
import type { Conversation, Message } from "@/lib/contracts";
import { chatSchema, limits } from "@/lib/validation";
import styles from "./chat-thread.module.css";

export function ChatThread({ itemId, conversationId }: { itemId?: string; conversationId?: string }) {
  const [id, setId] = useState(conversationId);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        if (id) {
          const { messages: entries } = await requestApi<{ messages: Message[] }>(`/api/chat/${id}`, "GET", undefined, controller.signal);
          setMessages(entries);
        } else if (itemId) {
          const { conversations } = await requestApi<{ conversations: Conversation[] }>(`/api/chat?barang=${encodeURIComponent(itemId)}`, "GET", undefined, controller.signal);
          if (conversations[0]) setId(conversations[0].id);
        }
      } catch (failure) { if (!controller.signal.aborted) setError(apiMessage(failure)); }
    }
    void load();
    const interval = window.setInterval(load, 7000);
    return () => { controller.abort(); window.clearInterval(interval); };
  }, [id, itemId]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const payload = chatSchema.safeParse(id ? { conversationId: id, body: draft } : { rentalItemId: itemId, body: draft });
    if (!payload.success) { setError(draft.trim() ? "Periksa pesanmu." : "Isi pesanmu."); return; }
    setPending(true);
    setError("");
    try {
      const result = await requestApi<{ conversationId: string }>("/api/chat", "POST", payload.data);
      setDraft("");
      setId(result.conversationId);
      const { messages: entries } = await requestApi<{ messages: Message[] }>(`/api/chat/${result.conversationId}`);
      setMessages(entries);
    } catch (failure) { setError(apiMessage(failure)); }
    finally { setPending(false); }
  }

  return (
    <div className={styles.thread}>
      <div role="log" aria-label="Pesan percakapan" className={styles.messages}>
        {messages.length ? messages.map((message) => (
          <div key={message.id} className={styles.message} data-mine={message.mine}>
            <strong>{message.mine ? "Kamu" : message.author}</strong><p>{message.body}</p>
          </div>
        )) : <p className={styles.empty}>Belum ada pesan.</p>}
      </div>
      <form className={styles.compose} method="post" onSubmit={send}>
        <FormTextarea name="message" label="Pesan" icon="chat" rows={2} maxLength={limits.message} placeholder="Tulis pesan…" value={draft} onChange={(event) => setDraft(event.target.value)} />
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <Button type="submit" disabled={pending}>{pending ? "Mengirim…" : "Kirim pesan"}</Button>
      </form>
    </div>
  );
}
