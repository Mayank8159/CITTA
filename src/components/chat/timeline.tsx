import { useState } from "react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { emotionKeys, type ChatTurn, type Emotion } from "@/types/citta";
import { colors, dimensions, dominant } from "@/lib/tone";

export type View = "user" | "response" | "state";

export function Timeline({turns,view}:{turns:ChatTurn[];view:View}) {
  const [visible, setVisible] = useState<Emotion[]>([...emotionKeys]);
  const [compare,setCompare] = useState(false);
  const data = turns.map(({reply},i) => {
    const values:Record<string,number> = {turn:i+1};
    for (const [name,scores] of [
      ["user",reply?.user_emotion],["response",reply?.response_emotion],
      ["state",reply?.state ?? reply?.transition?.current?.affect],
    ] as const) {
      for (const {key,value} of dimensions(scores)) values[name+key] = value*100;
    }
    return values;
  });
  const sources:View[] = compare ? ["user","response"] : [view];
  return <div className="timeline">
    <label><input type="checkbox" checked={compare} onChange={e=>setCompare(e.target.checked)}/> Compare your tone with CITTA’s</label>
    <p>{compare ? "Dashed lines show your tone. Solid lines show replies." :
      {user:"Your tone",response:"Response tone",state:"Simulated affect"}[view]} · % by turn</p>
    <div className="tone-legend">{emotionKeys.map(key=>
      <button key={key} aria-pressed={visible.includes(key)} onClick={()=>setVisible(visible.includes(key)?visible.filter(k=>k!==key):[...visible,key])}>
        <i style={{background:colors[key]}}/>{key}
      </button>)}</div>
    <ResponsiveContainer width="100%" height={186} minWidth={0}>
      <LineChart data={data} margin={{top:10,right:12,bottom:0,left:0}}>
        <XAxis dataKey="turn" tick={{fontSize:10}} stroke="var(--muted)" minTickGap={12}/>
        <YAxis domain={[0,100]} ticks={[0,50,100]} stroke="var(--muted)" width={26} tick={{fontSize:10}}/>
        <Tooltip isAnimationActive={false} position={{x:0,y:0}}
          content={({active,payload,label})=>{
            if(!active || !payload?.length) return null;
            const top = dominant(turns[Number(label)-1]?.reply?.response_emotion);
            return <div className="point-detail">Turn {label} {top && " · Dominant reply tone · "+top.key}
              {payload.map(line=><div key={String(line.dataKey)}>{line.name} · {Number(line.value).toFixed(2)}%</div>)}</div>;
          }}/>
        {sources.flatMap(source=>visible.map(key=><Line key={source+key} dataKey={source+key}
          name={({user:"You",response:"CITTA",state:"State"})[source]+" · "+key}
          stroke={colors[key]} strokeDasharray={compare && source==="user"?"4 3":undefined}
          dot={{r:2}} isAnimationActive={false} />))}
      </LineChart>
    </ResponsiveContainer>
  </div>;
}
