"use client";

import { Moon, Sun, Trash2 } from "lucide-react";
import { Confirm, PageIntro, Range, Toggle } from "@/components/ui/primitives";
import { useCitta } from "@/store/citta-store";

export default function SettingsPage() {
  const { settings, updateSettings, clearSessions, resetAll } = useCitta();
  return <div className="page">
    <PageIntro label="BROWSER PREFERENCES" title="Settings">Customize the workspace and manage this browser’s prototype data.</PageIntro>
    <div className="split">
      <div className="stack">
        <section className="panel stack"><h2>Appearance</h2>
          <div className="cluster" role="group" aria-label="Theme">
            <button className="button secondary" aria-pressed={settings.theme === "dark"} onClick={() => updateSettings({ theme: "dark" })}><Moon size={16}/> Void dark</button>
            <button className="button secondary" aria-pressed={settings.theme === "light"} onClick={() => updateSettings({ theme: "light" })}><Sun size={16}/> Warm ivory</button>
          </div>
          <Toggle label="Reduce motion" detail="Use static visuals and skip reply animations. System preferences also apply." checked={settings.reducedMotion} onChange={(reducedMotion) => updateSettings({ reducedMotion })}/>
        </section>
        <section className="panel stack"><h2>Conversation</h2><Toggle label="Reply animation" detail="Fade in new replies." checked={settings.typing} onChange={(typing) => updateSettings({ typing })}/></section>
        <section className="panel stack"><h2>Simulation defaults</h2>
          <Range label="Emotional persistence" value={settings.persistence} onChange={(persistence) => updateSettings({ persistence })}/>
          <Range label="Simulation speed" value={settings.speed} min={.5} max={3} step={.1} suffix="×" onChange={(speed) => updateSettings({ speed })}/>
        </section>
      </div>
      <section className="panel stack"><h2>Local data</h2><p>Conversations are stored on the server. This browser holds access cookies and session titles. Clearing browser data loses access.</p>
        <div className="cluster">
          <Confirm title="Clear session history?" description="This removes all conversations and their ratings from the server." action={clearSessions} trigger={<button className="button secondary"><Trash2 size={16}/> Clear session history</button>}/>
          <Confirm title="Reset preferences?" description="Restore default preferences and simulation settings." action={resetAll} trigger={<button className="button danger">Reset preferences</button>}/>
        </div>
      </section>
    </div>
  </div>;
}
