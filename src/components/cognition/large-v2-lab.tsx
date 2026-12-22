"use client";

import { useEffect, useRef, useState } from "react";
import { Activity, MessageSquare, Plus } from "lucide-react";
import { siteName } from "@/lib/brand";
import { api } from "@/lib/citta-service";
import { hybridMessage } from "@/lib/hybrid-message";
import type { Session } from "@/types/citta";

type Reply = {
  response: string;
  confidence?:number;
  source: string;
  subject: string;
  emotion: { style: string; scores: Record<string,number> };
  citation?: { url: string; title: string; snapshot: string; attribution: string; license: string };
};
type Validation={loss:number;perplexity:number};
type Metrics={version:string;parameters:number;processed:number;stage:string;full_validation?:Validation;metrics?:{validation?:Validation};config:{context:number}};
type Turn={prompt:string;text:string;ms:number;reply?:Reply;version?:string};
const checkpoint="4102755636e217d3";
const historyRows=[
  ["100K",8.0885,3256.70],["1M",7.0325,1132.82],["10M",4.5233,92.14],["50M",2.9658,19.41]
] as const;

function Report({data,latency}:{data:Metrics;latency?:number}){
  const validation=data.full_validation??data.metrics?.validation;
  return <details className="v2-report"><summary>Model information & training</summary>
    <dl className="data-list">{Object.entries({
      Model:"CITTA Large V2",Version:data.version,Architecture:"Custom Transformer",
      Parameters:data.parameters.toLocaleString("en-US"),"Training tokens":data.processed.toLocaleString("en-US"),
      Stage:data.stage,Context:data.config.context+" tokens","Validation loss":validation?.loss?.toFixed(5),
      Perplexity:validation?.perplexity?.toFixed(4),"Last response":latency===undefined?undefined:latency+" ms"
    }).map(([k,v])=>v!==undefined&&<div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <h3>Historical training results</h3>
    <p className="muted">Bars show perplexity on a logarithmic scale.</p>
    <table><thead><tr><th>Tokens</th><th>Loss</th><th>Perplexity</th></tr></thead>
      <tbody>{historyRows.map(([tokens,loss,p])=><tr key={tokens}><td>{tokens}</td><td>{loss.toFixed(4)}</td><td>{p.toFixed(2)}<div style={{width:100*Math.log(p)/Math.log(3256.7)+"%"}}/></td></tr>)}</tbody>
    </table>
  </details>;
}

function Output({turn,chat=false}:{turn:Turn;chat?:boolean}){
  const [copy,setCopy]=useState("Copy");
  const r=turn.reply,c=r?.citation;
  return <article className="chat-turn">
    <div className="user-message"><p>{turn.prompt}</p></div>
    <div className="assistant-message stack">
      <div className="assistant-heading">
      {chat && <><span className="brand-mark" aria-hidden="true"/><span className="assistant-brand" lang="sa-Deva">{siteName}</span></>}
      <small className="muted chat-small" title={turn.version}>{r?"Hybrid · "+r.source:chat?"Neural":"Neural · "+turn.version} · {turn.ms} ms
        {typeof r?.confidence==="number" && " · Confidence "+(100*r.confidence).toFixed(1)+"%"}</small>
      </div>
      <p style={{whiteSpace:"pre-wrap"}}>{turn.text||"End of text"}</p>
      {r?.emotion && <details><summary>Estimated input tone · {r.emotion.style}</summary>
        <dl className="data-list">{Object.entries(r.emotion.scores??{}).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{(v*100).toFixed(1)}%</dd></div>)}</dl></details>}
      {c && <p>{/^https?:\/\//i.test(c.url)?<a className="text-link" href={c.url} rel="noreferrer" target="_blank">{c.title}</a>:c.title} {[c.attribution,c.snapshot,c.license].filter(Boolean).join(" · ")}</p>}
      <button className="button small" disabled={!turn.text} onClick={async()=>{
        try{await navigator.clipboard.writeText(turn.text);setCopy("Copied")}catch{setCopy("Clipboard unavailable")}
      }}>{copy}</button>
    </div>
  </article>;
}

export function useLargeV2(chat: boolean){
  const [mode,choose]=useState<"neural"|"hybrid">("neural");
  const neural=mode==="neural";
  const [threads,save]=useState<Record<typeof mode,Turn[]>>({neural:[],hybrid:[]});
  const turns=threads[mode],last=turns.at(-1);
  const [drafts,setDrafts]=useState({neural:"",hybrid:""});
  const text=drafts[mode];
  function setText(value:string){setDrafts(prev=>({...prev,[mode]:value}))}
  const [history,setHistory]=useState<Record<typeof mode,Turn[][]>>({neural:[],hybrid:[]});
  function switchThread(index?:number){
    const saved=history[mode];
    const next=index===undefined?[]:saved[index];
    const rest=saved.filter((_,i)=>i!==index);
    setHistory({...history,[mode]:turns.length?[turns,...rest]:rest});
    save({...threads,[mode]:next});
    setText("");setComparison("");setError("");
  }
  const [online,status]=useState<boolean>();
  const lock=useRef(false);
  const retry=useRef<()=>Promise<void>>(async()=>{});
  const stream=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(stream.current)stream.current.scrollTop=stream.current.scrollHeight},[turns]);
  const [prior,setPrior]=useState(0);
  const [signal,setSignal]=useState(0.5);
  const [sample,setSample]=useState<Record<string,unknown>>();
  const [comparison,setComparison]=useState("");
  const [metrics,setMetrics]=useState<Metrics>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");

  async function run(task:()=>Promise<void>){
    if(lock.current)return;
    lock.current=true;
    setBusy(true);setError("");
    retry.current=task;
    try{await task()}catch(e){setError(e instanceof Error?e.message:"Request failed.")}
    finally{lock.current=false;setBusy(false)}
  }
  async function load(){
    try{
      const data=await api<Metrics>("v2Metrics");
      if(data.version!==checkpoint)throw Error("Unexpected checkpoint. Generation disabled.");
      setMetrics(data);status(true);
    }catch(e){status(false);throw e}
  }
  useEffect(()=>{
    if(!chat)return;
    let active=true;
    queueMicrotask(()=>{if(active)void run(load)});
    return ()=>{active=false};
  },[chat]);
  async function send(regenerate=false){
    const prompt=regenerate?last!.prompt:text.trim();
    const priorTurns=regenerate?turns.slice(0,-1):turns;
    const start=performance.now();
    let result:Omit<Turn,"ms"|"prompt">;
    try{
      if(neural){
        const message=[...priorTurns.slice(-5).map(t=>t.prompt+t.text),prompt].join("\n").slice(-2000);
        const data=await api<{version:string;text:string;experimental:boolean}>("v2Complete",{message});
        if(data.version!==checkpoint || !data.experimental || typeof data.text!=="string")throw Error("Unverified completion.");
        result={version:data.version,text:data.text};
      }else{
        // Previous tone can trigger a canned support reply on a completely unrelated turn.
        const reply=await api<Reply>("v2Chat",{
          message:hybridMessage(prompt),subject:last?.reply?.subject,
          history:turns.slice(-5).map(t=>t.prompt)
        });
        result={reply,text:reply.response};
      }
    }catch(e){status(false);throw e}
    status(true);
    save({...threads,[mode]:[...priorTurns,{...result,prompt,ms:Math.round(performance.now()-start)}]});
    if(!regenerate)setText("");
    setComparison("");
  }
  async function compare(){
    const ready=await api<{version:string;ready:boolean}>("ready");
    const name=ready.version==="1928ea42d9947a0e"?"Large V1":ready.version==="baa38725e7dc197c"?"Medium v15":null;
    if(!ready.ready || !name)throw Error("No verified comparison model available.");
    if(last?.reply?.source==="clarification" && name!=="Medium v15")throw Error("Medium is unavailable.");
    const session=await api<Session>("create");
    try{
      const r=await api<Reply>("chat",{message:last!.prompt,id:session.id,step:0,variant:0,persistence:0.65});
      setComparison(name+" · fresh session · "+r.response);
    }finally{await api("delete",{id:session.id})}
  }
  async function step(){
    const [row]=await api<Array<Record<string,unknown>&{citta:number}>>("v2Sim",{signal,prior});
    setSample(row);
    setPrior(row.citta);
  }

  function clear(){
    save({...threads,[mode]:[]});setComparison("");setText("");setError("");
  }
  function changeMode(value:typeof mode){
    choose(value);setError("");setComparison("");
  }
  return {mode,neural,turns,last,text,setText,online,stream,signal,setSignal,sample,setSample,setPrior,
    comparison,metrics,busy,error,run,load,send,compare,step,clear,changeMode,
    history:history[mode],switchThread,retry:()=>run(retry.current)};
}

type V2 = ReturnType<typeof useLargeV2>;

export function V2History({chat,close}:{chat:V2;close?:()=>void}){
  const {busy,turns,history,switchThread,neural}=chat;
  return <div className="chat-sidebar-inner">
    <button className="button primary" disabled={busy} onClick={()=>{if(turns.length)switchThread();close?.()}}>
      <Plus size={18}/> New conversation
    </button>
    <div className="history-header"><h2>{neural?"Neural":"Hybrid"} history</h2></div>
    <div className="session-list">
      {turns.length > 0 && <button aria-pressed="true" disabled={busy} onClick={close}><MessageSquare size={15}/><span>{turns[0].prompt}</span></button>}
      {history.map((thread,i)=><button key={i} disabled={busy} onClick={()=>{switchThread(i);close?.()}}>
        <MessageSquare size={15}/><span>{thread[0].prompt}</span>
      </button>)}
    </div>
    <p className="muted chat-small">V2 chats stay here until you leave or reload this page.</p>
  </div>;
}

export function V2Modes({chat}:{chat:V2}){
  return <div className="v2-switch" role="group" aria-label="V2 mode">
    {(["neural","hybrid"] as const).map(m=><button type="button" key={m} disabled={chat.busy}
      aria-pressed={m===chat.mode} onClick={()=>chat.changeMode(m)}>
      {m==="neural"?"Neural Generation":"Hybrid Assistant"}
    </button>)}
  </div>;
}

export function V2Replies({chat}:{chat:V2}){
  const {mode,turns,busy,last,neural,run,send,compare,comparison}=chat;
  return <>
    {turns.map((turn,i)=><Output chat key={mode+i+"-"+turn.ms} turn={turn}/>)}
    {last && <div className="cluster suggestions">
      {neural && <button disabled={busy} onClick={()=>run(()=>send(true))}>Regenerate</button>}
      <button disabled={busy} onClick={()=>run(compare)}>{last.reply?.source==="clarification"?"Ask Medium instead":"Compare with legacy model"}</button>
    </div>}
    {comparison && <p>{comparison}</p>}
  </>;
}

function Simulation({chat}:{chat:V2}){
  const {signal,setSignal,sample,setSample,setPrior,busy,run,step}=chat;
  return <details><summary>Cognitive simulation</summary>
    <h2>Conditions and change</h2>
    <label className="field">Signal {signal.toFixed(2)}<input type="range" min={-1} max={1} step={0.05} value={signal} onChange={e=>setSignal(Number(e.target.value))}/></label>
    <div className="cluster"><button className="button secondary" disabled={busy} onClick={()=>run(step)}>Advance state</button>
    <button className="button secondary" disabled={busy} onClick={()=>{setSample(undefined);setPrior(0)}}>Reset</button></div>
    {sample&&<dl className="data-list">{Object.entries(sample).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{typeof value==="number"?value.toFixed(3):Array.isArray(value)?value.map(v=>Array.isArray(v)?v.join(" → "):Number(v).toFixed(3)).join(", "):String(value)}</dd></div>)}</dl>}
    <small>These values illustrate a mathematical analogy. They provide no evidence of subjective experience.</small>

    </details>;
}

export function V2Insights({chat}:{chat:V2}){
  const {metrics,last,busy,run,load,neural}=chat;
  return <div className="inspector stack v2-insights">
    <h2 className="insight-title"><Activity size={19}/> Cognitive Insights</h2>
    <p className="muted">{neural?"Neural generation continues your text by up to 32 tokens. It may repeat words or phrases.":"Hybrid supports greetings, calculations and short check-ins."}</p>
    {metrics && <Report data={metrics} latency={last?.ms}/>}
    <Simulation chat={chat}/>
    <button className="text-link" disabled={busy} onClick={()=>run(load)}>Refresh model information</button>
  </div>;
}

export function LargeV2Lab(){
  const chat=useLargeV2(false);
  const {mode,neural,turns,last,text,setText,online,stream,comparison,metrics,busy,error,run,load,send,compare,clear,changeMode,retry}=chat;
  const examples=neural?["Once upon a time","The stars above the valley","In the early morning"]:["How are you?","2 + 3 * 4","15% of 240"];
  return <section className="panel stack v2" aria-label="CITTA Large V2">
    <div className="cluster"><span className="eyebrow">CITTA Large V2</span><strong>Experimental</strong>
      <small>100M parameters · 50M training tokens</small>
      <span className="muted">{online===undefined?"Unchecked":online?"Online":"Request failed"}</span></div>
    <div className="cluster">{(["neural","hybrid"] as const).map(m=><button className="button" key={m} disabled={busy} aria-pressed={m===mode} onClick={()=>changeMode(m)}>{m==="neural"?"Neural Generation":"Hybrid Assistant"}</button>)}
      <button className="button secondary" disabled={busy} onClick={()=>run(load)}>Checkpoint metrics</button></div>
    {metrics && <Report data={metrics} latency={last?.ms}/>}
    <p className="muted">{neural?"Pretrained only, without instruction tuning or alignment. Continues recent text by up to 32 tokens. Greedy decoding may repeat the same output.":"Hybrid handles greetings, calculations and simple check-ins. Ask “What did we discuss?” to review recent questions. For general knowledge, try Medium."}</p>
    <div ref={stream} className="v2-stream stack" role="log">{turns.map((t,i)=><Output key={i+"-"+t.ms+mode} turn={t}/>)}</div>
    {!last && <div className="cluster">{examples.map(v=><button key={v} disabled={busy} className="button small" onClick={()=>setText(v)}>{v}</button>)}</div>}
    <label className="field">Prompt<textarea rows={3} maxLength={2000} disabled={busy} value={text} placeholder={examples[0]} onChange={e=>setText(e.target.value)} onKeyDown={e=>{
      if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();if(text.trim())void run(()=>send())}
    }}/></label>
    <div className="cluster">
      <button className="button primary" disabled={busy||!text.trim()} onClick={()=>run(()=>send())}>{neural?"Continue text":"Ask hybrid assistant"}</button>
      {last&&neural&&<button className="button" disabled={busy} onClick={()=>run(()=>send(true))}>Regenerate</button>}
      {last&&<button className="button" disabled={busy} onClick={()=>run(compare)}>{last.reply?.source==="clarification"?"Ask Medium instead":"Compare with legacy model"}</button>}
      <button className="button" disabled={busy} onClick={clear}>Clear</button>
    </div>
    {comparison&&<p>{comparison}</p>}
    {busy&&<p role="status">Loading model...</p>}
    {error&&<p role="alert">{error} <button className="button small" onClick={retry}>Retry</button></p>}
    <Simulation chat={chat}/>
  </section>;
}
