"use client";
import Link from "next/link";
import {useState} from "react";
import {PageIntro} from "@/components/ui/primitives";
import {useCitta} from "@/store/citta-store";

export function MemoryExplorer(){
  const {sessions,activeId,selectSession,busy}=useCitta();
  const [query,search]=useState("");
  const turns=sessions.find(s=>s.id===activeId)?.turns??[];
  return <div className="page stack">
    <PageIntro title="Memory Explorer" label="CONVERSATION HISTORY">Search within a conversation saved by this browser.</PageIntro>
    <section className="panel stack">
      <label className="field">Conversation<select disabled={busy} value={activeId??""} onChange={e=>selectSession(e.target.value)}>
        <option disabled value="">Select conversation</option>
        {sessions.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}
      </select></label>
      <label className="field">Search messages<input value={query} onChange={e=>search(e.target.value)}/></label>
      <Link href="/chat" className="text-link">Open chat</Link>
    </section>
    {turns.filter(t=>(t.message+" "+t.reply?.response).toLowerCase().includes(query.toLowerCase())).map(t=>
      <article className="panel" key={t.id}><h2>{t.message}</h2><p>{t.reply?.response}</p></article>)}
  </div>
}
