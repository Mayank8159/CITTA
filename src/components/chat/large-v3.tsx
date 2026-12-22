"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Plus, RefreshCw, Trash2 } from "lucide-react";
import Markdown from "react-markdown";
import highlight from "rehype-highlight";
import { Confirm } from "@/components/ui/primitives";
import { v3 } from "@/lib/v3";
import { Orb } from "./tone";

type Ready={ready:boolean;status:string;modes:string[];model_version?:string|null};
type Session={id:string;title?:string};
type Tone={style?:string;scores?:Record<string,number>};
type Reply={
  response_id:string;response:string;source:string;model_version?:string|null;
  usage?:{input_tokens:number;output_tokens:number}; latency_ms?:number;
  state?:Record<string,unknown>;user_emotion?:Tone;response_emotion?:Tone;
  citations?:Array<{title:string;url?:string;passage?:string;license?:string;attribution?:string}>;
};
type Turn={message:string;reply:Reply};
const labels={hybrid:"Hybrid Assistant",neural:"Neural Chat",completion:"Text Completion"};

function Details({reply:r}:{reply:Reply}){
  return <>
    <small className="muted">{[r.source,r.model_version,
      typeof r.latency_ms==="number" && Math.round(r.latency_ms)+" ms",
      r.usage && Number.isFinite(r.usage.input_tokens) && Number.isFinite(r.usage.output_tokens) &&
        r.usage.input_tokens+" input / "+r.usage.output_tokens+" output tokens"].filter(Boolean).join(" · ")}</small>
    {r.citations?.map((c,i)=><details key={i}>
      <summary>Source · {c.title}</summary>
      {c.passage&&<p>{c.passage}</p>}
      {c.url?.startsWith("https://")&&<a href={c.url} target="_blank" rel="noopener noreferrer">Read source</a>}
      <small> {c.attribution} {c.license}</small>
    </details>)}
    {(r.user_emotion||r.response_emotion||r.state)&&<details>
      <summary>Cognitive insights</summary>
      <small>Tone estimates and simulated state are experimental.</small>
      {([["Input",r.user_emotion],["Response",r.response_emotion]] as const).map(([name,t])=>{
        return t&&<div key={String(name)}><strong>{String(name)} · {t.style}</strong>
          <dl className="data-list">{Object.entries(t.scores??{}).map(([k,v])=><div key={k}><dt>{k}</dt>
            <dd><meter aria-label={k} min={0} max={1} value={v}/> {Math.round(100*v)}%</dd></div>)}</dl></div>
      })}
      <dl className="data-list">{Object.entries(r.state??{}).map(([k,v])=>typeof v==="number"&&<div key={k}>
        <dt>{k}</dt><dd><meter min={-1} max={1} value={v} aria-label={k}/> {v.toFixed(3)}</dd></div>)}</dl>
    </details>}
  </>
}

export function LargeV3(){
  const [ready,setReady]=useState<Ready>();
  const [busy,setBusy]=useState(true);
  const [sessions,setSessions]=useState<Session[]>([]);
  const [id,setId]=useState("");
  const [turns,setTurns]=useState<Turn[]>([]);
  const [mode,setMode]=useState("hybrid");
  const [language,setLanguage]=useState("auto");
  const [max,setMax]=useState(128);
  const [temp,setTemp]=useState(0.7);
  const [top,setTop]=useState(0.9);
  const [draft,setDraft]=useState("");
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const end=useRef<HTMLDivElement>(null);
  const lock=useRef(false);
  async function run(action:()=>Promise<void>){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError("");setNotice("");
    try{await action()}
    catch(e){setError(e instanceof Error?e.message:"Request failed. Check your session.")}
    finally{lock.current=false;setBusy(false)}
  }
  async function connect(){
    setReady(undefined);
    const state=await v3<Ready>("ready");
    setReady(state);
    setMode(state.modes.includes("hybrid")?"hybrid":state.modes[0]??"");
    setSessions(await v3<Session[]>("sessions"));
  }
  useEffect(()=>{
    let mounted=true;
    queueMicrotask(()=>{if(mounted)void run(connect)});
    return ()=>{mounted=false};
  },[]);
  useEffect(()=>{if(turns.length)end.current?.scrollIntoView({block:"nearest"})},[turns]);
  function reset(){setId("");setTurns([]);setDraft("");setError("");setNotice("")}
  async function load(session_id:string){
    if(!session_id){reset();return}
    const conversation=await v3<{turns:Turn[]}>("history",{session_id});
    setTurns(conversation.turns);setId(session_id);setDraft("");
  }
  async function remove(){
    await v3("delete",{session_id:id});
    setSessions(sessions.filter(s=>s.id!==id));reset();
  }
  async function send(){
    if(!draft.trim()||!ready?.modes.includes(mode))return;
    const message=draft.trim();
    let session_id=id;
    if(!session_id){
      const created=await v3<Session>("create");
      session_id=created.id;
      setId(session_id);
      setSessions([{id:session_id,title:message.slice(0,55)},...sessions]);
    }
    const reply=await v3<Reply>("chat",{session_id,message,mode,language,
      temperature:temp,top_p:top,max_new_tokens:max});
    setTurns([...turns,{message,reply}]);setDraft("");
  }
  async function feedback(response_id:string,rating:number){
    await v3("feedback",{response_id,rating,session_id:id});
    setNotice("Feedback saved.");
  }
  async function regenerate(t:Turn){
    const reply=await v3<Reply>("regenerate",{session_id:id,response_id:t.reply.response_id});
    setTurns([...turns.slice(0,-1),{...t,reply}]);
  }
  const available=ready?.modes.includes(mode);
  const verified=ready?.ready&&ready.model_version;
  return <section className="panel stack v2 v3" aria-label="Large V3 conversation">
    <div className="cluster v3-status"><Orb phase={busy?"Processing":error?"Error":"Idle"} values={turns.at(-1)?.reply.response_emotion?.scores}/>
      <span className="eyebrow" role="status">{busy?"Working…":!ready?"Offline":verified?"Ready for testing · "+ready.model_version:"In development · retrieval preview"}</span>
      <button className="icon-button" aria-label="Refresh" title="Refresh" disabled={busy} onClick={()=>run(connect)}><RefreshCw size={16}/></button>
    </div>
    <p className="chat-small">Experimental. {verified?"Check generated answers against sources.":"Neural modes require a verified checkpoint."} This browser session keeps access to your history.</p>
    <div className="v3-history">
      <label className="field"><span className="sr-only">History</span><select disabled={busy} value={id} onChange={e=>run(()=>load(e.target.value))}>
        <option value="">New conversation</option>
        {sessions.map(s=><option key={s.id} value={s.id}>{s.title||s.id.slice(0,10)}</option>)}
      </select></label>
      <button className="icon-button" aria-label="New conversation" title="New conversation" disabled={busy} onClick={reset}><Plus size={18}/></button>
      <Confirm title="Delete conversation?" description="This removes this conversation from V3." action={()=>void run(remove)} trigger={<button className="icon-button" aria-label="Delete" title="Delete conversation" disabled={!id||busy}><Trash2 size={16}/></button>}/>
    </div>
    <div className="v3-modes">{Object.entries(labels).map(([value,label])=>
      <button key={value} className="button small" aria-pressed={mode===value} disabled={busy||!ready?.modes.includes(value)||(value!=="hybrid"&&!verified)} onClick={()=>setMode(value)}>{label}</button>)}</div>
    <div className="v2-stream stack" aria-live="polite">{turns.map((t,i)=><article className="chat-turn" key={t.reply.response_id}>
      <div className="user-message">{t.message}</div>
      <div className="assistant-message">
        <Markdown skipHtml disallowedElements={["img"]} rehypePlugins={[highlight]}>{t.reply.response}</Markdown>
        <Details reply={t.reply}/>
        <div className="cluster">
          <button className="button small" disabled={busy} onClick={()=>run(async()=>{await navigator.clipboard.writeText(t.reply.response);setNotice("Copied.")})}>Copy</button>
          {i===turns.length-1&&<button className="button small" disabled={busy} onClick={()=>run(()=>regenerate(t))}>Regenerate</button>}
          <button className="button small" disabled={busy} onClick={()=>run(()=>feedback(t.reply.response_id,1))}>Like</button>
          <button className="button small" disabled={busy} onClick={()=>run(()=>feedback(t.reply.response_id,-1))}>Dislike</button>
        </div>
      </div>
    </article>)}<div ref={end}/></div>
    <form className="stack" onSubmit={e=>{e.preventDefault();void run(send)}}>
      <label className="field">Message<textarea disabled={busy} maxLength={2000} rows={3} placeholder="Ask a question or continue a thought" value={draft}
        onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit()}}}
        onChange={e=>setDraft(e.target.value)}/></label>
      <div className="v3-send">
        <label className="field"><span className="sr-only">Language</span><select value={language} disabled={busy} onChange={e=>setLanguage(e.target.value)}>
          <option value="auto">Auto detect</option><option value="en">English</option><option value="hi">हिन्दी</option><option value="hinglish">Hinglish</option>
        </select></label>
        <button className="button primary" disabled={busy||!available||!draft.trim()}>Send <ArrowUp size={17}/></button>
      </div>
      {verified&&<details><summary>Generation settings</summary>
        <label className="field">Maximum tokens · {max}<input type="range" min={16} max={256} step={16} value={max} onChange={e=>setMax(+e.target.value)}/></label>
        <label className="field">Temperature · {temp}<input type="range" min={0.1} max={1.5} step={0.1} value={temp} onChange={e=>setTemp(+e.target.value)}/></label>
        <label className="field">Top p · {top}<input type="range" min={0.1} max={1} step={0.05} value={top} onChange={e=>setTop(+e.target.value)}/></label>
      </details>}
    </form>
    {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
  </section>
}
