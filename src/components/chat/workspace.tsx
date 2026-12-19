"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Activity, ArrowUp, ArrowUpRight, AudioLines, Copy, History, MessageSquare, Plus, RotateCcw, Settings2, ThumbsDown, ThumbsUp, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { EmotionBars, Valence } from "@/components/emotions/affect";
import { Confirm, Drawer } from "@/components/ui/primitives";
import { siteName } from "@/lib/brand";
import Markdown from "react-markdown";
import highlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import { useCitta } from "@/store/citta-store";
import { useMotionAllowed } from "@/hooks/use-motion";
import type { ChatTurn, Session } from "@/types/citta";

const prompts = [`How does ${siteName} work?`, "What are the five aggregates?", "Can a simulation be conscious?"];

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
  const state = response?.transition.current ;
  if(!state)return <p className="muted">Send a message to inspect its state.</p>;
  return <div className="stack inspector">
    <div className="eyebrow"><i/> COGNITIVE STATE</div>
    <div><h2>Mind monitor</h2><p className="muted chat-small">Updates after each reply.</p><p>{response?.model_version} &middot; {response?.source} &middot; {response?.routing?.intent}</p>{response?.reference!=null && <details><summary>Reference</summary>{JSON.stringify(response.reference)}</details>}</div>
    <dl className="data-list"><div><dt>Phase</dt><dd>{state.phase}</dd></div><div><dt>Strategy</dt><dd>{state.action}</dd></div><div><dt>Transition</dt><dd>#{state.step}</dd></div></dl>
    <div className="inspector-section"><h3>User emotion estimates</h3>{response ? <EmotionBars values={response.user_emotion}/> : <p className="muted chat-small">Awaiting a message.</p>}</div>
    <div className="inspector-section"><h3>Internal affect</h3><EmotionBars values={state.affect}/><Valence state={state}/></div>
    <div className="inspector-section"><h3>State trace</h3>{response ? <ol className="trace-list">{turns.slice(-4).reverse().map(({ id, reply }) => reply && <li key={id}><span>#{reply.transition_id}</span><span>{reply.transition.stimulus} → {reply.action}</span></li>)}</ol> : <p className="muted chat-small">No transitions yet.</p>}</div>
  </div>;
}
function Turn({ turn, sessionId, latest, busy, animate, regenerate }: {
  turn: ChatTurn; sessionId: string; latest: boolean; busy: boolean; animate: boolean; regenerate: () => void;
}) {
  const { reply } = turn;
  const replyText = reply?.response ?? "";
  const rating = useCitta((s) => s.feedback.find((item) => item.response_id === reply?.response_id)?.rating);
  const rate = useCitta((s) => s.rate);
  const [copyStatus, setCopyStatus] = useState<{ id: string; message: string }>();
  async function copy(id: string, text: string) {
    try { await navigator.clipboard.writeText(text); setCopyStatus({ id, message: "Copied" }); }
    catch { setCopyStatus({ id, message: "Clipboard unavailable" }); }
  }
  return <article className="chat-turn"><div className="user-message"><span className="label">You</span><p>{turn.message}</p></div>
    {reply && <motion.div initial={animate ? { opacity: .25, y: 4 } : false} animate={{ opacity: 1, y: 0 }} className="assistant-message">
      <div className="assistant-heading"><AudioLines size={16}/><span className="assistant-brand" lang="sa-Deva">{siteName}</span><span className="label">CITTA Small</span></div>
      <Markdown skipHtml disallowedElements={["img"]} rehypePlugins={[highlight]}>{replyText}</Markdown>
      <div className="cluster reply-actions">
        <button className="icon-button" title="Copy reply" aria-label="Copy reply" onClick={() => void copy(reply.response_id, replyText)}><Copy size={15}/></button>
        <button className="icon-button" title="Helpful" aria-label="Helpful" aria-pressed={rating === "up"} disabled={busy} onClick={() => rate({ session_id: sessionId, response_id: reply.response_id, rating: "up" })}><ThumbsUp size={15}/></button>
        <button className="icon-button" title="Not helpful" aria-label="Not helpful" aria-pressed={rating === "down"} disabled={busy} onClick={() => rate({ session_id: sessionId, response_id: reply.response_id, rating: "down" })}><ThumbsDown size={15}/></button>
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
  const {busy,error,status}=useCitta();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [animated, setAnimated] = useState<ChatTurn["id"] | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const allowMotion = useMotionAllowed();
  const previousReply = session?.turns.at(-1)?.reply?.response_id;
  useEffect(() => { if (busy || previousReply) bottom.current?.scrollIntoView({ block: "nearest" }); }, [previousReply,busy]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !draft.trim()) return;

    try {
      await send(draft, session?.id);
      const current = useCitta.getState();
      setAnimated(current.sessions.find((item) => item.id === (session?.id ?? current.activeId))?.turns.at(-1)?.reply?.response_id ?? null);
      setDraft("");
    } catch { return; }
  }
  async function retry(turnId: string) {
    if (!session || busy) return;

    try { await regenerate(session.id, turnId); setAnimated(turnId); }
    catch { return; }
  }
  return <div className="chat-layout">
    <aside className="chat-sidebar" aria-label="Sessions"><Sidebar/></aside>
    <section className="chat-main" aria-labelledby="chat-title">
      <div className="chat-toolbar"><div><div className="eyebrow"><i/> {status}</div><h1 id="chat-title">Conversation</h1></div><div className="cluster chat-toolbar-actions">
        <div className="chat-drawer"><Drawer title="Sessions" side="left" open={historyOpen} onOpenChange={setHistoryOpen} trigger={<button className="icon-button" aria-label="Session history" title="Session history"><History size={19}/></button>}><Sidebar close={() => setHistoryOpen(false)}/></Drawer></div>
        <div className="chat-drawer chat-drawer-inspector"><Drawer title="State inspector" trigger={<button className="icon-button" aria-label="State inspector" title="State inspector"><Activity size={19}/></button>}><Inspector session={session}/></Drawer></div>
        {session && <Confirm title="Clear this conversation?" description="This removes the conversation from the server." action={() => clearSession(session.id)} trigger={<button className="icon-button" aria-label="Clear conversation" title="Clear conversation" disabled={busy}><Trash2 size={17}/></button>}/>}
      </div></div>
      <div className="chat-stream" role="log" aria-label="Messages">
        {!session?.turns.length ? <div className="chat-empty"><div className="brand-mark" aria-hidden="true"/><h2>What’s on your mind?</h2><p>CITTA Small &middot; Cognitive Intelligence through Transient Thought Architecture</p><div className="cluster">{prompts.map((prompt) => <button className="button secondary" key={prompt} onClick={() => { setDraft(prompt); composer.current?.focus(); }}>{prompt}</button>)}</div></div>
          : session.turns.map((turn, index) => <Turn key={turn.reply?.response_id??turn.id} turn={turn} sessionId={session.id} latest={index === session.turns.length - 1} busy={busy} animate={allowMotion && settings.typing && animated === turn.reply?.response_id} regenerate={() => void retry(turn.reply?.response_id??turn.id)}/>)}
        {busy && <p role="status" className="muted waiting">Waiting for CITTA Small...</p>}
        <div ref={bottom}/>
      </div>
      <form className="composer" onSubmit={submit}>
        {error && <p role="alert" className="rose">{error}</p>}
        <div><textarea readOnly={busy} ref={composer} aria-label="Message" placeholder="Enter a message…" value={draft} maxLength={2000} rows={2} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); }
        }}/><button className="button primary" aria-label="Send message" disabled={busy || !draft.trim()}><ArrowUp size={19}/></button></div>
        <p>Enter to send &middot; Shift+Enter for a new line</p>
      </form>
    </section>
    <aside className="chat-inspector" aria-label="Cognitive state"><Inspector session={session}/></aside>
  </div>;
}
