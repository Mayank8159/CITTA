import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";

export const maxDuration = 60;
const fail = (status: number) => NextResponse.json({}, {status});
const valid = (id: unknown) => typeof id === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(id);

export async function POST(req: NextRequest) {
  if (req.headers.get("origin") !== req.nextUrl.protocol+"//"+req.headers.get("host") ||
      req.headers.get("content-type") !== "application/json" ||
      req.headers.get("sec-fetch-site") !== "same-origin") return fail(403);
  const token = process.env.CITTA_API_TOKEN?.trim();
  const base = process.env.CITTA_API_URL?.trim().replace(/\/+$/, "") || "https://rkhz7cngr0.execute-api.ap-southeast-2.amazonaws.com";
  const raw = await req.text();
  if (raw.length > 16000) return fail(422);
  const input = await Promise.resolve().then(()=>JSON.parse(raw)).catch(()=>null);
  if (!input) return fail(422);
  const {op,id,message,step,variant,persistence,response_id,rating,steps,weights,stimulus} = input;
  if (op==="v2Complete" || op==="v2Chat" || op==="v2Sim" || op==="v2Metrics"){
    const server=process.env.CITTA_V2_URL?.trim().replace(/\/+$/,"");
    const secret=process.env.CITTA_V2_TOKEN?.trim();
    if(!server || !secret)return fail(503);
    const prompt=(v:unknown)=>typeof v==="string" && !!v.trim() && v.length<=2000;
    if((op==="v2Complete" || op==="v2Chat") && !prompt(message))return fail(422);
    if(op==="v2Chat" && input.history!==undefined && (!Array.isArray(input.history) || input.history.length>5 || !input.history.every(prompt)))return fail(422);
    if(op==="v2Sim" && ![input.signal,input.prior??0].every(n=>Number.isFinite(n)&&Math.abs(n)<=1))return fail(422);
    const route=op==="v2Complete"?"/v2/complete":op==="v2Chat"?"/v2/chat":op==="v2Sim"?"/v2/simulate":"/v2/model";
    const payload=op==="v2Complete"?{message}:op==="v2Chat"?{message,subject:input.subject,previous:input.previous,history:input.history,private_documents:false,memory:false}:{signal:input.signal,prior:input.prior};
    try{
      const modelRead=op==="v2Metrics" || op==="v2Complete";
      const invoke=(ms:number)=>fetch(server+route,{method:op==="v2Metrics"?"GET":"POST",body:op==="v2Metrics"?undefined:JSON.stringify(payload),
        cache:"no-store",redirect:"error",signal:AbortSignal.timeout(ms),
        headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json"}});
      let r=await invoke(modelRead?31000:24000);
      // Retry only stateless model reads after a cold-start failure.
      if(modelRead && [500,502,503,504].includes(r.status)){
        await r.body?.cancel();
        r=await invoke(20000);
      }
      if(!r.ok)return fail(r.status);
      return NextResponse.json(await r.json(),{headers:{"Cache-Control":"private, no-store"}});
    }catch(e){return fail(e instanceof Error && e.name==="TimeoutError"?504:502)}
  }
  if (!token) return fail(503);
  const secure = req.nextUrl.protocol === "https:";
  const name = (key:string) => (secure ? "__Host-" : "") + "citta-" + key;
  const sign = (key:string) => createHmac("sha256",token).update("session:"+key).digest("hex");
  function owns(key: string) {
    const proof = Buffer.from(req.cookies.get(name(key))?.value ?? "");
    return proof.length === 64 && timingSafeEqual(proof, Buffer.from(sign(key)));
  }
  let path: string, body: unknown, method = "POST";
  switch(op){
    case "ready": path="/ready"; method="GET"; break;
    case "initial": path="/cognition/initial-state"; method="GET"; break;
    case "simulate": path="/cognition/simulate"; body={steps:1,persistence,stimulus}; break;
    case "train": path="/rl/simulate"; body={steps,weights}; break;
    case "stimuli": path="/cognition/stimuli"; method="GET"; break;
    case "sessions": {
      const prefix = name("");
      if (!req.cookies.getAll().some(cookie => {
        const key = cookie.name.slice(prefix.length);
        return cookie.name.startsWith(prefix) && valid(key) && owns(key);
      })) return fail(403);
      path = "/sessions";
      method = "GET";
      break;
    }
    case "create": path="/sessions"; body={}; break;
    default: {
      if(!valid(id)) return fail(422);
      if(!owns(id)) return fail(403);
      if(op==="get" || op==="delete" || op==="state" || op==="trace"){
        path="/sessions/"+id+(op==="state" || op==="trace"?"/"+op:"");
        method=op==="delete"?"DELETE":"GET";
      } else if(op==="chat" || op==="regenerate"){
        path=op==="chat"?"/chat":"/chat/regenerate";
        body={session_id:id,message,previous_state:{step},variant,persistence};
      } else if(op==="feedback"){
        path="/feedback"; body={session_id:id,response_id,rating};
      } else return fail(422);
    }
  }
  try {
    // Only the shared, static simulation presets can be cached.
    const caching = op==="initial" || op==="stimuli" ? {next:{revalidate:300}} : {cache:"no-store" as const};
    const upstream=await fetch(base+path,{method,body:JSON.stringify(body),...caching,
      redirect:"error",signal:AbortSignal.timeout(25000),
      headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"}});
    if(!upstream.ok) return fail(upstream.status);
    const data=op==="delete"?{}:await upstream.json();
    if (op === "sessions") {
      // The API token spans visitors. Return only signed browser sessions, never the global count or turns.
      const rows = Array.isArray(data) ? data : data.sessions ?? data.items;
      if (!Array.isArray(rows)) return fail(502);
      const sessions = rows.filter(row => valid(row?.id) && owns(row.id))
        .map(({id, title}) => ({id, title: typeof title === "string" ? title : "Conversation"}));
      return NextResponse.json(sessions, {headers: {"Cache-Control":"private, no-store"}});
    }
    // The simulation response includes shared history. Only forward the new sample.
    const sample=op==="simulate"?data.at(-1):null;
    const result=NextResponse.json(op==="simulate"?{id:sample.id,current:sample.current,stimulus:sample.stimulus}:op==="ready"?{ready:data.ready,version:data.version,name:data.name,profile:data.config?.profile}:data,
      {headers:{"Cache-Control":"private, no-store"}});
    if(op==="create" || op==="delete"){
      const key=op==="create"?data.id:id;
      if(!valid(key)) return fail(502);
      result.cookies.set(name(key),sign(key),{httpOnly:true,secure,sameSite:"strict",path:"/",maxAge:op==="create"?31536000:0});
    }
    return result;
  } catch(error) { return fail(error instanceof Error && error.name==="TimeoutError"?504:502); }
}
