import { useEffect, useState } from "react";
import { BookOpen, ChevronDown, Copy, ExternalLink, RotateCcw, Square, ThumbsDown, ThumbsUp, Volume2 } from "lucide-react";
import { useClientReady } from "@/hooks/use-motion";
import { useCitta } from "@/store/citta-store";
import type { ChatResponse, ChatTurn } from "@/types/citta";

export function Actions({reply,sessionId,regenerate}:{reply:ChatResponse;sessionId:string;regenerate?:()=>void}) {
  const id=reply.response_id;
  const rating=useCitta(s=>s.feedback.find(item=>item.response_id===id)?.rating);
  const {busy,rate}=useCitta();
  const [status,setStatus]=useState("");
  const [speaking,setSpeaking]=useState(false);
  const ready=useClientReady();
  const ref=reply.reference;
  useEffect(()=>()=>{if(speaking) window.speechSynthesis.cancel()},[speaking]);
  function speak() {
    const synth=window.speechSynthesis;
    synth.cancel();
    if(speaking) return setSpeaking(false);
    const utterance=new SpeechSynthesisUtterance(reply.response);
    utterance.lang=reply.routing?.language==="hi" || /[\u0900-\u097f]/.test(reply.response)?"hi-IN":"en-IN";
    utterance.onend=()=>setSpeaking(false);
    utterance.onerror=e=>{
      if(!["canceled","interrupted"].includes(e.error)) setStatus("Voice unavailable");
      setSpeaking(false);
    };
    setSpeaking(true);
    synth.speak(utterance);
  }
  async function copy(){
    try { await navigator.clipboard.writeText(reply.response); setStatus("Copied"); }
    catch { setStatus("Clipboard unavailable"); }
  }
  const audio=speaking?"Stop reading":"Read aloud";
  return <div className="cluster reply-actions">
    <button className="icon-button" title="Copy reply" aria-label="Copy reply" onClick={copy}><Copy size={15}/></button>
    {id && regenerate && <button className="icon-button" title="Regenerate reply" aria-label="Regenerate reply" disabled={busy} onClick={regenerate}><RotateCcw size={15}/></button>}
    {id && (["up","down"] as const).map(value=>{
      const label=value==="up"?"Helpful":"Not helpful";
      const Icon=value==="up"?ThumbsUp:ThumbsDown;
      return <button key={value} className="icon-button" title={label} aria-label={label} aria-pressed={rating===value} disabled={busy}
        onClick={()=>rate({session_id:sessionId,response_id:id,rating:value})}><Icon size={15}/></button>;
    })}
    {ready && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window &&
      <button className="icon-button" aria-label={audio} title={audio} onClick={speak}>{speaking?<Square size={15}/>:<Volume2 size={15}/>}</button>}
    {typeof ref==="string" && /^https?:\/\//i.test(ref) ?
      <a href={ref} target="_blank" rel="noopener noreferrer" className="icon-button" title="View reference" aria-label="View reference"><ExternalLink size={15}/></a>
      : ref!=null && <details><summary>View reference</summary>{typeof ref==="string"?ref:JSON.stringify(ref)}</details>}
    {status && <span role="status" className="chat-small muted">{status}</span>}
  </div>;
}

const subjects = ["Who was Ashoka?", "What is Hinduism?", "What is Buddhism?", "What is Jainism?", "What is gravity?",
  "What are the continents?", "What is photosynthesis?", "2 + 3 * 4", "What is the capital of India?", "Help me plan my day.", "नालंदा"];
const languages = [["Explain in Hindi","in Hindi"],["Explain in Hinglish","in Hinglish"],["Explain in English","in English"],["हिंदी में","हिंदी में"]];
export function Learn({choose,disabled}:{choose:(value:string)=>void;disabled:boolean}) {
  return <label className="learn-select" title="Lessons and language commands"><BookOpen size={16}/> Lessons &amp; languages <ChevronDown size={14}/>
    <select aria-label="Lessons and language commands" disabled={disabled} value="" onChange={e=>choose(e.target.value)}>
      <option value="" disabled>Choose a prompt</option>
      <optgroup label="Try a lesson">{subjects.map(item=><option key={item}>{item}</option>)}</optgroup>
      <optgroup label="Switch language on selected topics">{languages.map(([label,value])=><option key={value} value={value}>{label}</option>)}</optgroup>
      <optgroup label="Recall practice on selected lessons">{["Quiz me","सवाल पूछो","Show answer","जवाब बताओ"].map(item=><option key={item}>{item}</option>)}</optgroup>
    </select>
  </label>;
}

const quizCommand=/^(quiz me|सवाल पूछो)[.!?]?$/i;
export function FollowUps({turns,send,focus,disabled}:{turns:ChatTurn[];send:(message:string)=>void;focus:()=>void;disabled:boolean}) {
  const turn=turns.at(-1);
  const reply=turn?.reply;
  const route=reply?.routing;
  const hi=route?.language==="hi";
  const mix=route?.language==="mix";
  const quiz=hi?"सवाल पूछो":"Quiz me";
  const reveal=hi?"जवाब बताओ":"Show answer";
  const suggestions:string[][]=[];
  const practice=reply?.quiz?.question || (quizCommand.test(turn?.message.trim()??"") && route?.decision==="context");
  if(practice) suggestions.push([reveal]);
  else if(!route?.intent || ["chat","unknown"].includes(route.intent) || route.decision==="unsupported") return null;
  else if(quizCommand.test(turns.at(-2)?.message.trim()??"") && route.decision==="context") suggestions.push(["Retry quiz",quiz],[reveal]);
  else if(route.intent==="daily") suggestions.push(["Another tip"],["Tell me more"]);
  else {
    suggestions.push([hi?"और बताओ":mix?"aur batao":"Tell me more"]);
    if(hi || mix) suggestions.push([quiz],languages[2]);
    else suggestions.push(["Give me an example"],languages[0],languages[1]);
  }
  return <div className="cluster suggestions">
    {practice && <button disabled={disabled} onClick={focus}>Enter a short answer</button>}
    {suggestions.filter(([label,value])=>(value??label)!==turn?.message).map(([label,value])=>
      <button disabled={disabled} key={label} onClick={()=>send(value??label)}>{label}</button>)}
  </div>;
}
