import { ArrowUpRight, BookOpen, Calculator, Hand, Percent, Smile, Stars, Sunrise, Trees, CalendarDays, Languages, Orbit, Sprout } from "lucide-react";
import { siteName } from "@/lib/brand";

const mediumPrompts = [
  { icon: Orbit, color: "gold", label: `How does ${siteName} work?` },
  { icon: CalendarDays, color: "violet", label: "Help me plan my day", prompt: "Help me plan my day." },
  { icon: Sprout, color: "teal", label: "What is photosynthesis?" },
  { icon: Languages, color: "rose", label: "नालंदा", detail: "Nalanda" },
];

// Each line follows the same ridge, flattening as it approaches the water.
function Ridge({ path, lines, opacity }: { path: string; lines: number; opacity: number }) {
  return <g fill="none" stroke="currentColor" strokeWidth=".8" opacity={opacity}>
    <path d={path + " V110 H0 Z"} fill="var(--bg)" stroke="none"/>
    {Array.from({ length: lines }, (_, i) =>
      <path key={i} d={path} transform={`translate(0 110) scale(1 ${1-i/lines}) translate(0 -110)`}
        vectorEffect="non-scaling-stroke" opacity={i ? .68 - .55*i/lines : 1}/>
    )}
  </g>;
}

const horizon = <svg className="chat-horizon" viewBox="0 0 480 148" fill="none" aria-hidden="true">
  <defs>
    <radialGradient id="sun-light">
      <stop stopColor="#ffb345" stopOpacity=".35"/>
      <stop offset="1" stopColor="#e5902e" stopOpacity="0"/>
    </radialGradient>
    <linearGradient id="sun" x2="0" y2="1">
      <stop stopColor="#ffdf94"/>
      <stop offset="1" stopColor="#d89234"/>
    </linearGradient>
    <path id="star" d="M0 -5Q.5 -.6 4 0Q.5 .6 0 5Q-.5 .6 -4 0Q-.5 -.6 0 -5" fill="currentColor"/>
  </defs>
  <ellipse cx="240" cy="73" rx="110" ry="74" fill="url(#sun-light)"/>
  <circle cx="240" cy="68" r="32" fill="url(#sun)"/>
  <g stroke="currentColor" strokeWidth=".7">
    <circle cx="240" cy="68" r="42" opacity=".45"/>
    <circle cx="240" cy="68" r="53" opacity=".28" strokeDasharray="1 4"/>
    <path d="M176 68a64 64 0 0 1 128 0" opacity=".2"/>
  </g>
  <use href="#star" x="240" y="4"/>
  <use href="#star" x="151" y="39"/>
  <use href="#star" x="319" y="30"/>
  <use href="#star" x="380" y="57"/>
  <path d="M102 52h.1m21 -24h.1m40 -13h.1m10 36h.1m16 -28h.1m15 -15h.1m82 6h.1m14 34h.1m44 -31h.1m13 23h.1m47 6h.1" stroke="currentColor" opacity=".8" strokeWidth="2" strokeLinecap="round"/>
  <Ridge path="M0 96Q76 82 111 74C150 66 163 49 193 68S257 98 291 71S339 44 382 68S432 94 480 76" lines={14} opacity={.55}/>
  <Ridge path="M0 74C72 74 77 41 135 67S218 106 264 87S342 59 397 87Q441 103 480 88" lines={17} opacity={.9}/>
  <Ridge path="M0 95C57 89 89 64 136 85S216 118 310 95S392 58 480 84" lines={13} opacity={.8}/>
  <path stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity=".75"
    d="M55 110H425M136 115h54m84 0h70m-138 0h50m-28 5h43m-58 5h34m-11 5h19m-27 5h12m1 5h4"/>
</svg>;

const icons = { neural: [BookOpen, Stars, Sunrise, Trees], hybrid: [Hand, Calculator, Smile, Percent] };
const starters = {
  neural: ["Once upon a time", "The stars above the valley", "In the early morning", "At the edge of the forest"],
  hybrid: ["How are you?", "2 + 3 * 4", "I’m feeling happy", "15% of 240"],
};

export function Welcome({ prepare, mode }: { prepare: (text: string) => void; mode?: keyof typeof starters }) {
  const prompts = mode ? mediumPrompts.map(({color},i)=>({
    icon:icons[mode][i],color,label:starters[mode][i],prompt:undefined,detail:undefined,
  })) : mediumPrompts;
  return <div className="chat-empty">
    {horizon}
    <h2>{mode==="neural" ? <>Start a <em>story</em></> : <>What’s on your <em>mind?</em></>}</h2>
    <p>{mode==="neural" ? "Write a few words and CITTA will continue your text." :
      mode==="hybrid" ? "Try a calculation, say hello, or share how you feel." :
      "Ask a question, explore a topic, or plan your day."}</p>
    <div className="chat-prompts">
      {prompts.map(({ icon: Icon, color, label, prompt, detail }) =>
        <button key={label} onClick={() => prepare(prompt ?? label)}>
          <span className={color}><Icon size={19}/></span>
          <span>{label}{detail && <small> · {detail}</small>}</span>
          <ArrowUpRight size={16}/>
        </button>)}
    </div>
  </div>;
}
