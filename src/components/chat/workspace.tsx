"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Activity, ArrowUp, ArrowUpRight, GraduationCap, History, MessageSquare, Plus, RefreshCw, Settings2, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { Analysis, Orb, type Phase } from "./tone";
import { Actions, FollowUps, Learn } from "./actions";
import { Insights } from "./insights";
import { badges } from "@/lib/tone";
import { Confirm, Drawer } from "@/components/ui/primitives";
import { siteName } from "@/lib/brand";
import Markdown from "react-markdown";
import highlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import { useCitta } from "@/store/citta-store";
import { useMotionAllowed } from "@/hooks/use-motion";
import type { ChatTurn } from "@/types/citta";

const prompts = [`How does ${siteName} work?`, "I'm worried. Help me plan my day.", "नालंदा", "What is photosynthesis?"];

function Sidebar({ close }: { close?: () => void }) {
  const { sessions, activeId, newSession, selectSession, busy, syncSessions } = useCitta();
  return <div className="chat-sidebar-inner stack">
    <button disabled={busy} className="button primary" onClick={() => { newSession(); close?.(); }}><Plus size={17}/> New conversation</button>
    <div className="cluster"><span className="label">Session history</span>{!!sessions.length && <button disabled={busy} className="icon-button" onClick={syncSessions} aria-label="Refresh sessions" title="Refresh sessions"><RefreshCw size={14}/></button>}</div>
    {sessions.length ? <div className="session-list">{sessions.map((session) =>
      <button disabled={busy} key={session.id} aria-pressed={session.id === activeId} title={session.title} onClick={() => { selectSession(session.id); close?.(); }}><MessageSquare size={15}/><span>{session.title}</span></button>
    )}</div> : <p className="muted chat-small">Your conversations will appear here.</p>}
    <div className="chat-sidebar-links"><Link href="/mind"><Activity size={16}/> Mind Lab <ArrowUpRight size={13}/></Link><Link href="/settings"><Settings2 size={16}/> Settings <ArrowUpRight size={13}/></Link></div>
  </div>;
}
function Turn({turn,sessionId,regenerate,animate}:{turn:ChatTurn;sessionId:string;regenerate?:()=>void;animate:boolean}) {
  const reply=turn.reply;
  const quiz=reply?.quiz?.question;
  const labels=reply?badges(reply):[];
  return <article className="chat-turn">
    <div className="user-message"><span className="label">You</span><p>{turn.message}</p></div>
    {reply && <motion.div initial={animate?{opacity:.25,y:4}:false} animate={{opacity:1,y:0}} className="assistant-message">
      <div className="assistant-heading"><span className="brand-mark" aria-hidden="true"/><span className="assistant-brand" lang="sa-Deva">{siteName}</span>
        {labels.length>0 && <span className="chat-small muted">{labels.join(" · ")}</span>}
      </div>
      <div className={quiz?"quiz-card":undefined} lang={reply.routing?.language==="hi"?"hi":undefined}>
        {quiz && <div className="eyebrow"><GraduationCap size={16}/> Recall practice</div>}
        <Markdown skipHtml disallowedElements={["img"]} rehypePlugins={[highlight]}>{quiz || reply.response}</Markdown>
      </div>
      <Analysis reply={reply}/>
      <Actions reply={reply} sessionId={sessionId} regenerate={regenerate}/>
    </motion.div>}
  </article>;
}

export function ChatWorkspace() {
  const {activeId,sessions,send,regenerate,clearSession,settings,busy,error,status,model,version,stale,selectSession}=useCitta();
  const session=sessions.find(s=>s.id===activeId);
  const last=session?.turns.at(-1)?.reply;
  const [draft,setDraft]=useState("");
  const [historyOpen,setHistoryOpen]=useState(false);
  const [insights,setInsights]=useState(true);
  const [pending,setPending]=useState("");
  const [responding,setResponding]=useState("");
  const bottom=useRef<HTMLDivElement>(null);
  const composer=useRef<HTMLTextAreaElement>(null);
  const allowMotion=useMotionAllowed();
  const needsRefresh=!!activeId && stale.includes(activeId);
  const phase:Phase=error?"Error":pending?"Processing":responding?"Responding":draft?"Listening":last?"Completed":"Idle";
  useEffect(()=>{
    if(!responding)return;
    const timer=setTimeout(()=>setResponding(""),800);
    return ()=>clearTimeout(timer);
  },[responding]);
  useEffect(()=>{bottom.current?.scrollIntoView({block:"nearest",behavior:"instant"})},[last?.response_id,pending]);
  function prepare(text:string){
    setDraft(text);
    composer.current?.focus();
  }
  async function submit(text:string, retry=false) {
    if(busy || !text.trim() || needsRefresh) return;
    setPending(retry?"Regenerating…":text);
    try {
      if(retry && session && last) await regenerate(session.id,last.response_id);
      else await send(text,session?.id);
      const current=useCitta.getState();
      setResponding(current.sessions.find(s=>s.id===current.activeId)?.turns.at(-1)?.reply?.response_id??"");
      if(!retry && text===draft)setDraft("");
    } catch { /* The store presents errors and reconciles uncertain writes. */ }
    finally {setPending("")}
  }
  function onSubmit(e:FormEvent) {
    e.preventDefault();
    void submit(draft);
  }
  return <div className={"chat-layout"+(insights?"":" insights-hidden")}>
    <aside className="chat-sidebar" aria-label="Sessions"><Sidebar/></aside>
    <section className="chat-main" aria-labelledby="chat-title">
      <div className="chat-toolbar">
        <div className="model-info">
          <Orb phase={phase} values={last?.response_emotion}/>
          <div><h1 id="chat-title">{model}</h1><div className="connection" role="status" title={version} data-status={status}>
            <i/>{status}{version && <span>{version}</span>}
          </div></div>
        </div>
        <div className="cluster chat-toolbar-actions">
          <div className="chat-drawer"><Drawer title="Sessions" side="left" open={historyOpen} onOpenChange={setHistoryOpen} trigger={<button className="icon-button" aria-label="Session history" title="Session history"><History size={19}/></button>}><Sidebar close={()=>setHistoryOpen(false)}/></Drawer></div>
          <div className="chat-drawer chat-drawer-inspector"><Drawer title="Cognitive Insights" trigger={<button className="icon-button" aria-label="Cognitive Insights" title="Cognitive Insights"><Activity size={19}/></button>}><Insights session={session}/></Drawer></div>
          <button className="icon-button insight-toggle" title="Cognitive Insights" aria-label="Cognitive Insights" aria-expanded={insights} onClick={()=>setInsights(!insights)}><Activity size={19}/></button>
          {session && <Confirm title="Clear this conversation?" description="This removes the conversation from the server." action={()=>clearSession(session.id)} trigger={<button className="icon-button" aria-label="Clear conversation" title="Clear conversation" disabled={busy}><Trash2 size={17}/></button>}/>}
        </div>
      </div>
      <div className="chat-stream" role="log" aria-label="Messages">
        {!session?.turns.length && !pending && !busy && <div className="chat-empty">
          <div className="brand-mark" aria-hidden="true"/><h2>What’s on your mind?</h2>
          <p>Try a lesson, ask a question or plan your day.</p>
          <div className="cluster">{prompts.map(prompt=><button className="button secondary" key={prompt} onClick={()=>prepare(prompt)}>{prompt}</button>)}</div>
          <p className="chat-small">Selected topics support English, Hindi and Hinglish.</p>
        </div>}
        {session?.turns.map((turn,index)=>
          <Turn key={turn.reply?.response_id??turn.id} turn={turn} sessionId={session.id}
            animate={allowMotion && settings.typing && responding===turn.reply?.response_id}
            regenerate={index===session.turns.length-1?()=>void submit(turn.message,true):undefined}/>)}
        {pending && <div className="waiting" role="status"><span>{pending}</span><p><i/> Waiting for {model}…</p></div>}
        {busy && !pending && <span role="status" className="muted chat-small">Syncing…</span>}
        {session && !pending && <FollowUps turns={session.turns} disabled={busy || needsRefresh} send={text=>void submit(text)} focus={()=>composer.current?.focus()}/>}
        <div ref={bottom}/>
      </div>
      <form className="composer" onSubmit={onSubmit}>
        {error && <p role="alert">{error}</p>}
        {needsRefresh && <button type="button" className="text-link" disabled={busy} onClick={()=>selectSession(activeId)}>Refresh conversation</button>}
        <div><Learn choose={prepare} disabled={busy}/><textarea readOnly={busy} ref={composer} aria-label="Message" placeholder="Enter a message…" value={draft} maxLength={2000} rows={2}
          onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{
            if(e.key==="Enter" && !e.shiftKey && !e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit()}
          }}/>
          <button className="button primary" aria-label="Send message" disabled={busy || needsRefresh || !draft.trim()}><ArrowUp size={19}/></button></div>
        <p>Lessons &amp; languages · Enter to send · Shift+Enter for a new line</p>
      </form>
    </section>
    {insights && <aside className="chat-inspector" aria-label="Cognitive Insights"><Insights key={activeId} session={session}/></aside>}
  </div>;
}
