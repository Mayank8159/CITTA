"use client";

import { LargeV3 } from "./large-v3";
import Link from "next/link";
import { useLargeV2, V2History, V2Insights, V2Modes, V2Replies } from "@/components/cognition/large-v2-lab";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Activity, ArrowDown, ArrowUp, ArrowUpRight, BookOpen, ChevronDown, GraduationCap, History, MessageSquare, MessagesSquare, PanelLeft, PanelRight, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { Analysis, Orb, type Phase } from "./tone";
import { Actions, FollowUps, Learn } from "./actions";
import { Welcome } from "./welcome";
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

function Sidebar({ close }: { close?: () => void }) {
  const { sessions, activeId, newSession, selectSession, busy, syncSessions } = useCitta();
  const [query, setQuery] = useState("");
  const matches = sessions.filter(s => (s.title || "New conversation").toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="chat-sidebar-inner">
    <button disabled={busy} className="button primary" onClick={() => { newSession(); setQuery(""); close?.(); }}>
      <Plus size={18}/> New conversation
    </button>
    <div className="history-header">
      <h2>Session history</h2>
      <button disabled={busy} className="icon-button" onClick={syncSessions} aria-label="Refresh sessions" title="Refresh sessions"><RefreshCw size={15}/></button>
    </div>
    {(sessions.length > 4 || query) && <label className="history-search">
      <Search size={15}/>
      <input type="search" aria-label="Search history" placeholder="Search history" value={query} onChange={e => setQuery(e.target.value)}/>
    </label>}
    {sessions.length ? <div className="session-list">
      {matches.map(session =>
        <button disabled={busy} key={session.id} aria-pressed={session.id === activeId} title={session.title} onClick={() => { selectSession(session.id); close?.(); }}>
          <MessageSquare size={15}/><span>{session.title || "New conversation"}</span>
        </button>
      )}
      {!matches.length && <p className="muted chat-small">No matching conversations</p>}
    </div> : <div className="history-empty">
      <MessagesSquare size={28} strokeWidth={1.4}/>
      <p>No conversations yet</p>
      <span>Your chats will appear here.</span>
    </div>}
    <div className="chat-sidebar-links">
      <Link href="/mind"><Activity size={17}/> Mind Lab <ArrowUpRight size={14}/></Link>
      <Link href="/learning"><BookOpen size={17}/> Learning <ArrowUpRight size={14}/></Link>
    </div>
  </div>;
}
function Turn({turn,sessionId,regenerate,animate}:{turn:ChatTurn;sessionId:string;regenerate?:()=>void;animate:boolean}) {
  const reply=turn.reply;
  const quiz=reply?.quiz?.question;
  const labels=reply?badges(reply):[];
  return <article className="chat-turn">
    <div className="user-message"><span className="sr-only">You</span><p>{turn.message}</p></div>
    {reply && <motion.div initial={animate?{opacity:.25,y:4}:false} animate={{opacity:1,y:0}} className="assistant-message">
      <div className="assistant-heading"><span className="brand-mark" aria-hidden="true"/><span className="assistant-brand" lang="sa-Deva">{siteName}</span>
        {labels.length>0 && <span className="chat-small muted">{labels.join(" · ")}</span>}
      </div>
      <div className={quiz?"reply-body quiz-card":"reply-body"} lang={reply.routing?.language==="hi"?"hi":undefined}>
        {quiz && <div className="eyebrow"><GraduationCap size={16}/> Recall practice</div>}
        <Markdown skipHtml disallowedElements={["img"]} rehypePlugins={[highlight]}>{quiz || reply.response}</Markdown>
      </div>
      <Analysis reply={reply}/>
      <Actions reply={reply} sessionId={sessionId} regenerate={regenerate}/>
    </motion.div>}
  </article>;
}

export function ChatWorkspace() {
  const [model,setModel]=useState("medium");
  const [seenV3,viewV3]=useState(false);
  useEffect(()=>{
    const saved=localStorage.getItem("citta-model");
    if(saved==="v2"||saved==="v3") queueMicrotask(()=>{setModel(saved);if(saved==="v3")viewV3(true)});
  },[]);
  const selector=<div className="chat-model"><select className="model-picker" aria-label="AI model" value={model} onChange={e=>{
    localStorage.setItem("citta-model",e.target.value);
    if(e.target.value==="medium")void useCitta.getState().checkConnection();
    setModel(e.target.value);
    if(e.target.value==="v3")viewV3(true);
  }}>
    <option disabled>CITTA Nano · unavailable</option>
    <option disabled>CITTA Small · unavailable</option>
    <option value="medium">CITTA Medium v15</option>
    <option disabled>CITTA Large V1 · unavailable</option>
    <option value="v2">CITTA Large V2</option>
    <option value="v3">CITTA Large V3</option>
  </select><ChevronDown size={15} aria-hidden="true"/></div>;
  return <>
    <div hidden={model==="v3"}><ChatPanel v2={model==="v2"} selector={model!=="v3" && selector}/></div>
    {seenV3 && <div hidden={model!=="v3"} className="page stack v2-page"><h1 className="sr-only">CITTA Large V3</h1>{model==="v3" && selector}<LargeV3/></div>}
  </>;
}

function ChatPanel({selector,v2}:{selector:React.ReactNode;v2:boolean}) {
  const medium=useCitta();
  const large=useLargeV2(v2);
  const {activeId,sessions,send,regenerate,clearSession,settings,stale,selectSession}=medium;
  const session=v2 ? undefined : sessions.find(s=>s.id===activeId);
  const last=session?.turns.at(-1)?.reply;
  const latest=v2 ? large.last : last;
  const {busy,error}=v2 ? large : medium;
  const model=v2 ? "CITTA Large V2" : medium.model;
  const version=v2 ? large.metrics?.version : medium.version;
  const status=v2 ? (large.online===undefined?"Connecting":large.online?"Online":"Offline") : medium.status;
  const [mediumDraft,setMediumDraft]=useState("");
  const draft=v2 ? large.text : mediumDraft;
  const setDraft=v2 ? large.setText : setMediumDraft;
  const [historyOpen,setHistoryOpen]=useState(false);
  const [sidebar,setSidebar]=useState(true);
  const [insights,setInsights]=useState(true);
  const [mediumPending,setPending]=useState<{text:string;retry:boolean} | null>(null);
  const [responding,setResponding]=useState("");
  const [showLatest, setShowLatest] = useState(false);
  const stream=useRef<HTMLDivElement>(null);
  const composer=useRef<HTMLTextAreaElement>(null);
  const allowMotion=useMotionAllowed();
  const pending=v2 ? null : mediumPending;
  const needsRefresh=!v2 && !!activeId && stale.includes(activeId);
  const phase:Phase=error?"Error":(pending || (v2 && busy))?"Processing":!v2 && responding?"Responding":draft?"Listening":latest?"Completed":"Idle";
  useEffect(()=>{
    if(!responding)return;
    const timer=setTimeout(()=>setResponding(""),800);
    return ()=>clearTimeout(timer);
  },[responding]);
  const visible = Boolean(selector);
  useLayoutEffect(() => {
    const log = stream.current;
    if (!log || !visible) return;
    // Keep the beginning of a long answer in view when the reply arrives.
    const answer = !pending && latest && log.querySelector("article:last-of-type .assistant-message");
    log.scrollTop = answer ? log.scrollTop + answer.getBoundingClientRect().top - log.getBoundingClientRect().top - 16
      : pending || latest ? log.scrollHeight : 0;
  }, [latest, pending, visible, v2, large.comparison]);
  useEffect(() => {
    const log = stream.current;
    if (!log || !visible) return;
    const update = () => setShowLatest(log.scrollHeight - log.clientHeight - log.scrollTop > 90);
    const observer = new ResizeObserver(update);
    observer.observe(log);
    log.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      log.removeEventListener("scroll", update);
    };
  }, [visible, latest, pending, v2, large.comparison]);
  useLayoutEffect(() => {
    const field = composer.current;
    if (!field || !visible) return;
    const resize = () => {
      field.style.height = "auto";
      field.style.height = field.scrollHeight + "px";
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [draft, visible, sidebar, insights]);
  function prepare(text:string){
    setDraft(text);
    composer.current?.focus();
  }
  async function submit(text:string, retry=false) {
    if(busy || !text.trim() || needsRefresh) return;
    const fromComposer = !retry && text === draft;
    setPending({ text, retry });
    if (fromComposer) setDraft("");
    try {
      if(retry && session && last) await regenerate(session.id,last.response_id);
      else await send(text,session?.id);
      const current=useCitta.getState();
      setResponding(current.sessions.find(s=>s.id===current.activeId)?.turns.at(-1)?.reply?.response_id??"");
    } catch {
      if (fromComposer) setDraft(text);
    } finally {
      setPending(null);
    }
  }
  function onSubmit(e:FormEvent) {
    e.preventDefault();
    if(v2){
      if(!busy && draft.trim()) void large.run(()=>large.send());
    } else void submit(draft);
  }
  const inspector=v2 ? <V2Insights chat={large}/> : <Insights key={activeId} session={session}/>;
  const history=(close?:()=>void)=>v2 ? <V2History chat={large} close={close}/> : <Sidebar close={close}/>;
  return <div className={"chat-layout"+(insights?"":" insights-hidden")+(sidebar?"":" sidebar-hidden")}>
    <aside className="chat-sidebar" aria-label="Sessions">{history()}</aside>
    <section className="chat-main" aria-labelledby="chat-title">
      <div className="chat-toolbar">
        <div className="model-info">
          <button className="icon-button sidebar-toggle" title="Session history" aria-label="Session history" aria-expanded={sidebar} onClick={()=>setSidebar(!sidebar)}><PanelLeft size={18}/></button>
          <div className="chat-drawer"><Drawer title="Sessions" side="left" open={historyOpen} onOpenChange={setHistoryOpen} trigger={<button className="icon-button" aria-label="Session history" title="Session history"><History size={19}/></button>}>{history(()=>setHistoryOpen(false))}</Drawer></div>
          <Orb phase={phase} values={last?.response_emotion}/>
          <h1 id="chat-title" className="sr-only">{model}</h1>
          <div className="model-status">
            {selector}
            <div className="connection" role="status" title={version || status} data-status={status}>
              <i/>{status}
            </div>
          </div>
        </div>
        <div className="chat-toolbar-actions">
          {v2 && latest && <Confirm title="Clear this conversation?" description="This removes the current V2 conversation." action={large.clear}
            trigger={<button className="icon-button" aria-label="Clear conversation" disabled={busy}><Trash2 size={17}/></button>}/>}
          {session && <Confirm title="Clear this conversation?" description="This removes the conversation from the server." action={()=>clearSession(session.id)} trigger={<button className="icon-button" aria-label="Clear conversation" title="Clear conversation" disabled={busy}><Trash2 size={17}/></button>}/>}
          <div className="chat-drawer-inspector"><Drawer title="Cognitive Insights" trigger={<button className="icon-button" aria-label="Cognitive Insights" title="Cognitive Insights"><Activity size={19}/></button>}>{inspector}</Drawer></div>
          <button className="icon-button insight-toggle" title="Cognitive Insights" aria-label="Cognitive Insights" aria-expanded={insights} onClick={()=>setInsights(!insights)}><PanelRight size={18}/></button>
        </div>
      </div>
      <div ref={stream} className="chat-stream" role="log" aria-label="Messages">
        {!latest && !session?.turns.length && !pending && !busy && <Welcome prepare={prepare} mode={v2?large.mode:undefined}/>}
        {v2 && <V2Replies chat={large}/>}
        {session?.turns.map((turn,index)=>
          <Turn key={turn.reply?.response_id??turn.id} turn={turn} sessionId={session.id}
            animate={allowMotion && settings.typing && responding===turn.reply?.response_id}
            regenerate={index===session.turns.length-1?()=>void submit(turn.message,true):undefined}/>)}
        {pending && <div className="chat-turn" role="status">
          {!pending.retry && <div className="user-message"><p>{pending.text}</p></div>}
          <div className="waiting"><i/>{pending.retry ? "Regenerating reply…" : "Thinking…"}</div>
        </div>}
        {busy && !pending && <span role="status" className="muted chat-small">{v2?"Working…":"Syncing…"}</span>}
        {session && !pending && <FollowUps turns={session.turns} disabled={busy || needsRefresh} send={text=>void submit(text)} focus={()=>composer.current?.focus()}/>}
      </div>
      <form className="composer" onSubmit={onSubmit}>
        {showLatest && latest && <button type="button" className="icon-button jump-latest" aria-label="Jump to latest message"
          onClick={() => stream.current?.scrollTo({ top: stream.current.scrollHeight, behavior: allowMotion ? "smooth" : "instant" })}>
          <ArrowDown size={18}/>
        </button>}
        {error && <p role="alert">{error} {v2 && <button type="button" className="text-link" onClick={large.retry}>Retry</button>}</p>}
        {needsRefresh && <button type="button" className="text-link" disabled={busy} onClick={()=>selectSession(activeId)}>Refresh conversation</button>}
        <div className="message-box">
          <textarea readOnly={busy} ref={composer} aria-label="Message" placeholder={v2 && large.neural?"Start a passage…":"Message CITTA…"} value={draft} maxLength={2000} rows={1}
            onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{
              if(e.key==="Enter" && !e.shiftKey && !e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit()}
            }}/>
          <div className="composer-tools">
            {v2 ? <V2Modes chat={large}/> : <Learn choose={prepare} disabled={busy}/>}
            <span className="draft-count" aria-live="polite">{draft.length >= 1800 && draft.length + " / 2000"}</span>
            <button className="send-button" aria-label={v2 && large.neural?"Continue text":"Send message"} title={v2 && large.neural?"Continue text":"Send message"} disabled={busy || needsRefresh || !draft.trim()}><ArrowUp size={21} strokeWidth={2.3}/></button>
          </div>
        </div>
        <p className="composer-hint"><kbd>Enter</kbd> to send <span>·</span> <kbd>Shift + Enter</kbd> for a new line</p>
      </form>
    </section>
    {insights && <aside className="chat-inspector" aria-label="Cognitive Insights">{inspector}</aside>}
  </div>;
}
