"use client";
import {useState} from "react";
import {metrics,type Metrics} from "@/lib/v3-metrics";
import {v3} from "@/lib/v3";

const history=[
  [100000,8.0885,3256.70],[1000000,7.0325,1132.82],[10000000,4.5233,92.14],[50000000,2.9658,19.41]
];
type Model={parameters:number;processed:number;stage:string;model_version:string;quantization?:string;config?:{layers:number;width:number;context:number}};
const names:Record<string,string>={
  processed:"Cumulative tokens",stage_tokens:"Stage tokens",target:"Stage budget",train_loss:"Training loss",
  lr:"Learning rate",grad_norm:"Gradient norm",tokens_s:"Training tokens per second",peak_allocated:"Peak VRAM (bytes)",
  elapsed_s:"Duration (seconds)",eta_s:"Estimated time remaining (seconds)",checkpoint_bytes:"Checkpoint size (bytes)"
};
const fmt=(n:number)=>n.toLocaleString("en-US",{maximumSignificantDigits:6});

export function V3Report(){
  const [rows,setRows]=useState<Metrics[]>([]);
  const [model,setModel]=useState<Model>();
  const [evaluation,setEvaluation]=useState<Record<string,number>>({});
  const [status,setStatus]=useState("In development");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function check(){
    setBusy(true);setModel(undefined);setEvaluation({});
    try{
      const state=await v3<{ready:boolean}>("ready");
      if(!state.ready){setStatus("In development");return}
      const info=await v3<Model>("model");
      if(!info.model_version)throw Error();
      setModel(info);setStatus("Ready for testing");
      const result=await v3<{metrics:Record<string,number>}>("evaluation").catch(()=>null);
      setEvaluation(result?.metrics??{});
    }catch{setStatus("Offline")}
    finally{setBusy(false)}
  }
  async function load(files:File[]){
    try{
      if(!files.length)return;
      if(files.length>30||files.some(f=>f.size>8192))throw Error();
      const next=await Promise.all(files.map(async f=>metrics(JSON.parse(await f.text()))));
      setRows(old=>Array.from(new Map([...old,...next].map(row=>[row.stage+"-"+row.step,row])).values()).sort((a,b)=>a.processed-b.processed||a.step-b.step).slice(-60));
      setError("");
    }catch{setError("Choose up to 30 sanitized V3 metrics JSON files of at most 8 KiB each.")}
  }
  const latest=rows.at(-1);
  return <section className="panel stack v2 v3 v2-report" aria-label="Large V3 training">
    <div className="eyebrow">CITTA Large V3 · {status}</div>
    <h2>Training history</h2>
    <div className="cluster"><button className="button small secondary" disabled={busy} onClick={check}>{busy?"Checking…":"Check V3 checkpoint"}</button>
      {model&&<small>{model.model_version} · {model.stage}</small>}</div>
    {model&&<dl className="data-list">
      <div><dt>Decoder parameters</dt><dd>{fmt(model.parameters)}</dd></div>
      <div><dt>Processed</dt><dd>{fmt(model.processed)}</dd></div>
      {model.config&&<div><dt>Architecture</dt><dd>{model.config.layers} layers · {model.config.width} wide · {model.config.context} context</dd></div>}
      {typeof model.quantization==="string"&&<div><dt>Quantization</dt><dd>{model.quantization}</dd></div>}
      {Object.entries(evaluation).map(([k,v])=>Number.isFinite(v)&&<div key={k}><dt>{k.replaceAll("_"," ")}</dt><dd>{fmt(v)}</dd></div>)}
    </dl>}
    <p>V2 validation history and local V3 imports. Bars show validation loss. Compare results only on matching evaluation splits.</p>
    <div style={{overflowX:"auto"}}><table><thead><tr><th>Run</th><th>Tokens</th><th>Loss</th><th>Perplexity</th></tr></thead><tbody>
      {[...history.map(([tokens,loss,ppl])=>({run:"V2",tokens,loss,ppl})),...rows.map(m=>({run:"V3 "+m.stage,tokens:m.processed,loss:m.validation_loss,ppl:m.perplexity}))].map(({run,tokens,loss,ppl},i)=>
        <tr key={i}><td>{run}</td><td>{fmt(tokens)}</td><td>{loss.toFixed(4)}<div style={{width:Math.min(100,loss*10)+"%"}}/></td><td>{ppl.toFixed(2)}</td></tr>)}
    </tbody></table></div>
    <label className="field">Import Colab metrics locally<input type="file" accept=".json" multiple onChange={e=>{void load(Array.from(e.target.files??[]));e.target.value=""}}/></label>
    <small>Only sanitized latest-metrics.json snapshots. Imports stay in this tab and do not change the online service.</small>
    {error&&<p role="alert">{error}</p>}
    {latest&&<>
      <h3>Imported · {latest.stage}</h3>
      {latest.gpu&&<p>GPU {latest.gpu}</p>}
      <progress aria-label="Stage progress" max={latest.target} value={latest.stage_tokens}/> {fmt(latest.stage_tokens)} / {fmt(latest.target)} stage tokens
      <dl className="data-list">{Object.entries(latest).map(([k,v])=>typeof v==="number"&&k!=="version"&&<div key={k}><dt>{names[k]??k.replaceAll("_"," ")}</dt><dd>{fmt(v)}</dd></div>)}</dl>
      <button className="button small" onClick={()=>setRows([])}>Clear imports</button></>}
  </section>
}
