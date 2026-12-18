"use client";

import { BookOpen, Database, Layers3, RotateCcw, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { PageIntro } from "@/components/ui/primitives";
import { cittaService } from "@/lib/citta-service";
import { useCitta } from "@/store/citta-store";
import type { MemoryKind } from "@/types/citta";

const kinds = { working: Layers3, episodic: Database, semantic: BookOpen };
const dateFormatter = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

export function MemoryExplorer() {
  const { hiddenMemory, hideMemory, resetMemory } = useCitta();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<MemoryKind | "all">("all");
  const [announcement, setAnnouncement] = useState("");
  const records = cittaService.listMemory().filter((record) => !hiddenMemory.includes(record.id) &&
    (kind === "all" || kind === record.kind) &&
    [record.title, record.description, ...record.tags].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="page">
    <PageIntro label="PROTOTYPE MEMORY INTERFACE" title="Memory Explorer">Browse illustrative working, episodic, and semantic records. Relevance scores are simulated.</PageIntro>
    <div className="panel memory-toolbar inline-fields">
      <label className="field memory-search">Search memory<span><Search size={16}/><input type="search" value={query} placeholder="Find a concept or event" onChange={(event) => setQuery(event.target.value)}/></span></label>
      <label className="field">Memory type<select aria-label="Memory type" value={kind} onChange={(event) => setKind(event.target.value as MemoryKind | "all")}><option value="all">All types</option><option>working</option><option>episodic</option><option>semantic</option></select></label>
      <button className="button secondary" onClick={() => { resetMemory(); setQuery(""); setKind("all"); setAnnouncement("Example records restored."); }}><RotateCcw size={15}/> Restore examples</button>
    </div>
    <p className="muted spaced" role="status">{records.length} {records.length === 1 ? "record" : "records"}{announcement && ` · ${announcement}`}</p>
    {records.length ? <div className="memory-grid spaced">{records.map((record) => {
      const Icon = kinds[record.kind];
      return <article className="panel stack" key={record.id}>
        <div className="card-top"><span className="eyebrow"><Icon size={17}/> {record.kind}</span><button className="icon-button" aria-label={`Delete ${record.title}`} onClick={() => { hideMemory(record.id); setAnnouncement(`${record.title} deleted locally.`); }}><Trash2 size={16}/></button></div>
        <h2>{record.title}</h2><p>{record.description}</p><div className="cluster">{record.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>
        <dl className="data-list"><div><dt>Timestamp (UTC)</dt><dd><time dateTime={record.timestamp}>{dateFormatter.format(new Date(record.timestamp))}</time></dd></div><div><dt>Relevance</dt><dd>{record.relevance.toFixed(2)}</dd></div></dl>
      </article>;
    })}</div> : <div className="panel spaced"><h2>No matching records</h2><p>Change your search or restore the example records.</p></div>}
  </div>;
}
