import { useState } from "react";
import dynamic from "next/dynamic";
import { ChartNoAxesCombined } from "lucide-react";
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
    <div className="insight-title"><ChartNoAxesCombined size={18}/> Cognitive Insights</div>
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
    </> : <p className="muted">Send a message to compare your tone, CITTA’s response and the simulated cognitive state.</p>}
    <p className="muted chat-small">{disclaimer}</p>
  </div>;
}
