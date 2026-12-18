"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Activity, ArrowUp, ArrowUpRight, AudioLines, Copy, History, MessageSquare, Plus, RotateCcw, Settings2, ThumbsDown, ThumbsUp, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { EmotionBars, Valence } from "@/components/emotions/affect";
import { Confirm, Drawer } from "@/components/ui/primitives";
import { siteName } from "@/lib/brand";
import { cittaService } from "@/lib/citta-service";
import { useCitta } from "@/store/citta-store";
import { useMotionAllowed } from "@/hooks/use-motion";
import type { ChatTurn, Session } from "@/types/citta";

const prompts = [`How does ${siteName} work?`, "What are the five aggregates?", "Can a simulation be conscious?"];
const baseline = cittaService.initialState();

function Sidebar({ close }: { close?: () => void }) {
  const { sessions, activeId, newSession, selectSession } = useCitta();
  return <div className="chat-sidebar-inner stack">
    <button className="button primary" onClick={() => { newSession(); close?.(); }}><Plus size={17}/> New conversation</button>
    <p className="label">Session history</p>
    {sessions.length ? <div className="session-list">{sessions.map((session) =>
      <button key={session.id} aria-pressed={session.id === activeId} title={session.title} onClick={() => { selectSession(session.id); close?.(); }}><MessageSquare size={15}/><span>{session.title}</span></button>
    )}</div> : <p className="muted chat-small">Your conversations will appear here.</p>}
    <div className="chat-sidebar-links"><Link href="/mind"><Activity size={16}/> Mind Lab <ArrowUpRight size={13}/></Link><Link href="/settings"><Settings2 size={16}/> Settings <ArrowUpRight size={13}/></Link></div>
  </div>;
}
function Inspector({ session }: { session?: Session }) {
  const turns = session?.turns ?? [];
  const response = turns.at(-1)?.reply;
  const state = response?.transition.current ?? baseline;
  return <div className="stack inspector">
    <div className="eyebrow"><i/> SIMULATED STATE</div>
    <div><h2>Mind monitor</h2><p className="muted chat-small">Updates after each local reply.</p></div>
    <dl className="data-list"><div><dt>Phase</dt><dd>{state.phase}</dd></div><div><dt>Strategy</dt><dd>{state.action}</dd></div><div><dt>Transition</dt><dd>#{state.step}</dd></div></dl>
    <div className="inspector-section"><h3>User emotion estimates</h3>{response ? <EmotionBars values={response.user_emotion}/> : <p className="muted chat-small">Awaiting a message.</p>}</div>
    <div className="inspector-section"><h3>Internal affect</h3><EmotionBars values={state.affect}/><Valence state={state}/></div>
    <div className="inspector-section"><h3>State trace</h3>{response ? <ol className="trace-list">{turns.slice(-4).reverse().map(({ id, reply }) => reply && <li key={id}><span>#{reply.transition_id}</span><span>{reply.transition.stimulus} → {reply.action}</span></li>)}</ol> : <p className="muted chat-small">No transitions yet.</p>}</div>
  </div>;
}
function RevealedReply({ text, animate }: { text: string; animate: boolean }) {
  const [length, setLength] = useState(animate ? 0 : text.length);
  useEffect(() => {
    if (!animate) return;
    const timer = window.setInterval(() => setLength((value) => {
      const next = Math.min(text.length, value + 4);
      if (next === text.length) window.clearInterval(timer);
      return next;
    }), 20);
    return () => window.clearInterval(timer);
  }, [animate, text]);
  return <p><span className="sr-only">{text}</span><span aria-hidden="true">{animate ? text.slice(0, length) : text}</span></p>;
}
function Turn({ turn, sessionId, latest, busy, animate, regenerate }: {
  turn: ChatTurn; sessionId: string; latest: boolean; busy: boolean; animate: boolean; regenerate: () => void;
}) {
  const { reply } = turn;
  const replyText = reply?.response.replace(/\bCITTA\b/g, siteName) ?? "";
  const rating = useCitta((s) => s.feedback.find((item) => item.response_id === reply?.response_id)?.rating);
  const rate = useCitta((s) => s.rate);
  const [copyStatus, setCopyStatus] = useState<{ id: string; message: string }>();
  async function copy(id: string, text: string) {
    try { await navigator.clipboard.writeText(text); setCopyStatus({ id, message: "Copied" }); }
    catch { setCopyStatus({ id, message: "Clipboard unavailable" }); }
  }
  return <article className="chat-turn"><div className="user-message"><span className="label">You</span><p>{turn.message}</p></div>
    {reply && <motion.div initial={animate ? { opacity: .25, y: 4 } : false} animate={{ opacity: 1, y: 0 }} className="assistant-message">
      <div className="assistant-heading"><AudioLines size={16}/><span className="assistant-brand" lang="sa-Deva">{siteName}</span><span className="label">Simulated reply</span></div>
      <RevealedReply key={reply.response_id} text={replyText} animate={animate}/>
      <div className="cluster reply-actions">
        <button className="icon-button" title="Copy reply" aria-label="Copy reply" onClick={() => void copy(reply.response_id, replyText)}><Copy size={15}/></button>
        <button className="icon-button" title="Helpful" aria-label="Helpful" aria-pressed={rating === "up"} onClick={() => rate({ session_id: sessionId, response_id: reply.response_id, rating: "up" })}><ThumbsUp size={15}/></button>
        <button className="icon-button" title="Not helpful" aria-label="Not helpful" aria-pressed={rating === "down"} onClick={() => rate({ session_id: sessionId, response_id: reply.response_id, rating: "down" })}><ThumbsDown size={15}/></button>
        {latest && <button className="icon-button" title="Regenerate reply" aria-label="Regenerate reply" disabled={busy} onClick={regenerate}><RotateCcw size={15}/></button>}
        <span role="status" className="chat-small muted">{copyStatus?.id === reply.response_id && copyStatus.message}</span>
      </div>
    </motion.div>}
  </article>;
}
export function ChatWorkspace() {
  const { activeId, sessions, send, regenerate, clearSession, settings } = useCitta();
  const session = sessions.find((item) => item.id === activeId);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [animated, setAnimated] = useState<ChatTurn["id"] | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const allowMotion = useMotionAllowed();
  const previousReply = session?.turns.at(-1)?.reply?.response_id;
  useEffect(() => { if (previousReply) bottom.current?.scrollIntoView({ block: "nearest" }); }, [previousReply]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !draft.trim()) return;
    setBusy(true); setError("");
    try {
      await send(draft, session?.id);
      const current = useCitta.getState();
      setAnimated(current.sessions.find((item) => item.id === (session?.id ?? current.activeId))?.turns.at(-1)?.id ?? null);
      setDraft("");
    } catch { setError("The local reply could not be generated. Try again."); }
    finally { setBusy(false); }
  }
  async function retry(turnId: string) {
    if (!session || busy) return;
    setBusy(true); setError("");
    try { await regenerate(session.id, turnId); setAnimated(turnId); }
    catch { setError("The local reply could not be regenerated."); }
    finally { setBusy(false); }
  }
  return <div className="chat-layout">
    <aside className="chat-sidebar" aria-label="Sessions"><Sidebar/></aside>
    <section className="chat-main" aria-labelledby="chat-title">
      <div className="chat-toolbar"><div><div className="eyebrow"><i/> FRONTEND MOCK</div><h1 id="chat-title">Conversation</h1></div><div className="cluster chat-toolbar-actions">
        <div className="chat-drawer"><Drawer title="Sessions" side="left" open={historyOpen} onOpenChange={setHistoryOpen} trigger={<button className="icon-button" aria-label="Session history" title="Session history"><History size={19}/></button>}><Sidebar close={() => setHistoryOpen(false)}/></Drawer></div>
        <div className="chat-drawer chat-drawer-inspector"><Drawer title="State inspector" trigger={<button className="icon-button" aria-label="State inspector" title="State inspector"><Activity size={19}/></button>}><Inspector session={session}/></Drawer></div>
        {session && !!session.turns.length && <Confirm title="Clear this conversation?" description="This removes the messages and feedback for this session from this browser." action={() => clearSession(session.id)} trigger={<button className="icon-button" aria-label="Clear conversation" title="Clear conversation" disabled={busy}><Trash2 size={17}/></button>}/>}
      </div></div>
      <div className="chat-stream" role="log" aria-label="Messages">
        {!session?.turns.length ? <div className="chat-empty"><div className="brand-mark" aria-hidden="true"/><h2>What’s on your mind?</h2><p>Start a conversation and watch how a local mock reply changes the simulated cognitive state.</p><div className="cluster">{prompts.map((prompt) => <button className="button secondary" key={prompt} onClick={() => { setDraft(prompt); composer.current?.focus(); }}>{prompt}</button>)}</div></div>
          : session.turns.map((turn, index) => <Turn key={turn.id} turn={turn} sessionId={session.id} latest={index === session.turns.length - 1} busy={busy} animate={allowMotion && settings.typing && animated === turn.id} regenerate={() => void retry(turn.id)}/>)}
        {busy && <p role="status" className="muted">Preparing local reply…</p>}
        <div ref={bottom}/>
      </div>
      <form className="composer" onSubmit={submit}>
        {error && <p role="alert" className="rose">{error}</p>}
        <div><textarea ref={composer} aria-label="Message" placeholder="Enter a message…" value={draft} maxLength={2000} rows={2} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); }
        }}/><button className="button primary" aria-label="Send message" disabled={busy || !draft.trim()}><ArrowUp size={19}/></button></div>
        <p>Scripted replies and local emotion estimates.</p>
      </form>
    </section>
    <aside className="chat-inspector" aria-label="Cognitive state"><Inspector session={session}/></aside>
  </div>;
}
