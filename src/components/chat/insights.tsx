import { useState } from "react";
import dynamic from "next/dynamic";
import { Activity, Info } from "lucide-react";
import { Valence } from "@/components/emotions/affect";
import { api } from "@/lib/citta-service";
import { dominant } from "@/lib/tone";
import type { Session } from "@/types/citta";
import { Bars, disclaimer } from "./tone";
import type { View } from "./timeline";

const Timeline = dynamic(()=>import("./timeline").then(m=>m.Timeline),{ssr:false});
const tabs = {user:"Your Emotional Tone",response:"CITTA's Response Tone",state:"Cognitive State"};

function Trace({id}:{id:string}) {
  const [result,setResult]=useState("");
  async function load() {
    setResult("Loading…");
    try {
      const trace=await api<unknown>("trace",{id});
      setResult(JSON.stringify(trace,null,2));
    } catch {setResult("Trace unavailable. Close and reopen to retry.")}
  }
  return <details onToggle={e=>{if(e.currentTarget.open) void load()}}>
    <summary>Session trace</summary><pre>{result}</pre>
  </details>;
}

export function Insights({session}:{session?:Session}) {
  const [selected,select] = useState(-1);
  const [view,change] = useState<View>("response");
  const [timeline,show] = useState(false);
  const turns=session?.turns ?? [];
  const index=selected<0 || selected>=turns.length ? turns.length-1 : selected;
  const reply=turns[index]?.reply;
  const current=reply?.transition?.current;
  const top=dominant(reply?.response_emotion);
  const scores={user:reply?.user_emotion,response:reply?.response_emotion,state:reply?.state ?? current?.affect};
  return <div className="inspector stack">
    <h2 className="insight-title"><Activity size={19}/> Cognitive Insights</h2>
    {turns.length ? <>
      <label className="field">Inspect a turn
        <select value={index} onChange={e=>select(Number(e.target.value)===turns.length-1?-1:Number(e.target.value))}>
          {turns.map((turn,i)=><option key={turn.id} value={i}>{i+1} · {turn.message.slice(0,50)}</option>)}
        </select>
      </label>
      <div className="tone-tabs" role="tablist" aria-label="Cognitive Insights" aria-orientation="vertical">
        {(Object.keys(tabs) as View[]).map(key=><button role="tab" key={key} aria-selected={view===key}
          tabIndex={view===key?0:-1} onClick={()=>change(key)} onKeyDown={e=>{
            if(!["ArrowDown","ArrowUp"].includes(e.key))return;
            e.preventDefault();
            const list=e.currentTarget.parentElement!.children;
            const next=(Object.keys(tabs).indexOf(key)+(e.key==="ArrowDown"?1:2))%3;
            (list[next] as HTMLButtonElement).focus();
            change(Object.keys(tabs)[next] as View);
          }}>{tabs[key]}</button>)}
      </div>
      <section role="tabpanel" aria-label={tabs[view]}>
        <p className="muted chat-small">{view==="state"?"Simulated affect after this turn":view==="user"?"Estimated tone of your message":top?"Dominant response emotion · "+top.key:"Response tone"}</p>
        <Bars values={scores[view]} levels={view==="response"?reply?.response_emotion_levels:undefined}/>
        {view==="state" && current && <>
          <Valence state={current}/>
          <dl className="data-list"><div><dt>Phase</dt><dd>{current.phase}</dd></div><div><dt>Strategy</dt><dd>{current.action}</dd></div><div><dt>Step</dt><dd>{current.step}</dd></div></dl>
          {session && <Trace key={turns.at(-1)?.reply?.response_id} id={session.id}/>}
        </>}
      </section>
      <details onToggle={e=>show(e.currentTarget.open)}><summary>Emotional timeline</summary>
        {timeline && <Timeline turns={turns} view={view}/>}
      </details>
      <p className="chat-small muted">{[reply?.source,reply?.routing?.intent,reply?.model_version].filter(Boolean).join(" · ")}</p>
    </> : <div className="insights-empty">
      <svg viewBox="0 0 186 62" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        {[2,4,2,6,8,4,10,18,12,6,14,28,20,10,16,38,56,32,14,8,24,36,22,14,8,12,18,10,4,6,4,2,2].map((height,i)=>
          <path key={i} d={`M${13+i*5} ${31-height/2}v${height}`} opacity={1-Math.abs(i-16)/20}/>)}
      </svg>
      <h3>No insights yet</h3>
      <p>Send a message to see your tone, CITTA’s response tone, and the simulated cognitive state.</p>
    </div>}
    <p className="insight-note"><Info size={15}/>{disclaimer}</p>
  </div>;
}
