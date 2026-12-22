import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 60;
const fail = (status:number) => NextResponse.json({}, {status});
const identifier = (s:unknown) => typeof s==="string" && /^[a-zA-Z0-9_-]{1,96}$/.test(s);
const within = (x:unknown,min:number,max:number) => typeof x==="number" && x>=min && x<=max;

export async function POST(req:NextRequest){
  const secure = req.nextUrl.protocol==="https:";
  if(req.headers.get("origin")!==req.nextUrl.protocol+"//"+req.headers.get("host")
    || req.headers.get("sec-fetch-site")!=="same-origin"
    || req.headers.get("content-type")!=="application/json") return fail(403);
  const secret=process.env.CITTA_V3_TOKEN?.trim();
  const base=process.env.CITTA_V3_URL?.trim().replace(/\/+$/,"");
  if(!base || !secret) return fail(503);
  if(!/^https:\/\//.test(base) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) return fail(503);
  if(Number(req.headers.get("content-length"))>16384) return fail(413);
  const reader=req.body?.getReader();
  if(!reader) return fail(422);
  const bytes=new Uint8Array(16384);
  let offset=0;
  for(;;){
    const {value,done}=await reader.read();
    if(done)break;
    if(value.length+offset>bytes.length){await reader.cancel(); return fail(413)}
    bytes.set(value,offset);
    offset+=value.length;
  }
  let input;
  try { input=JSON.parse(new TextDecoder().decode(bytes.subarray(0,offset))) } catch {return fail(422)}
  if(!input || typeof input!=="object")return fail(422);
  const {op,session_id,response_id,rating,message,mode,language,temperature,top_p,max_new_tokens}=input;
  let method="GET", path:string, body:unknown;
  switch(op){
    case "ready": case "model": case "training": case "evaluation": case "sessions":
      path=op;break;
    case "create": method="POST"; path="sessions"; body={};break;
    case "history": case "delete":
      if(!identifier(session_id))return fail(422);
      path="sessions/"+session_id;
      if(op==="delete")method="DELETE";
      break;
    case "chat":
      if(!identifier(session_id) || typeof message!=="string" || !message.trim() || message.length>2000
        || !["hybrid","neural","completion"].includes(mode) || !["auto","en","hi","hinglish"].includes(language)
        || !within(temperature,0,1.5) || !within(top_p,0.1,1)
        || !Number.isInteger(max_new_tokens) || !within(max_new_tokens,1,256))return fail(422);
      path="chat";method="POST";body={message,mode,language,temperature,top_p,max_new_tokens,session_id};
      break;
    case "regenerate": case "feedback":
      if(!identifier(session_id)||!identifier(response_id)||(op==="feedback" && ![1,-1].includes(rating)))return fail(422);
      method="POST"; path=op;
      body={session_id,response_id,...(op==="feedback"?{rating}:{})};
      break;
    default:return fail(422);
  }
  const cookie=(secure?"__Host-":"")+"citta-v3";
  const mac=(id:string)=>createHmac("sha256",secret).update("browser-v3:"+id).digest("hex");
  let identity=req.cookies.get(cookie)?.value??"";
  const id=identity.slice(0,64);
  if(!/^[a-f0-9]{128}$/.test(identity)||!timingSafeEqual(Buffer.from(identity.slice(64)),Buffer.from(mac(id)))){
    const fresh=randomBytes(32).toString("hex");
    identity=fresh+mac(fresh);
  }
  try {
    const res=await fetch(base+"/v3/"+path,{method,cache:"no-store",redirect:"error",
      headers:{Authorization:"Bearer "+secret,"X-Citta-Client":identity.slice(0,64),"Content-Type":"application/json"},
      body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(52000)});
    if(!res.ok)return fail(res.status);
    const response=NextResponse.json(await res.json(),{headers:{"Cache-Control":"private, no-store"}});
    response.cookies.set(cookie,identity,{httpOnly:true,sameSite:"strict",secure,path:"/"});
    return response;
  } catch(e){return fail(e instanceof Error && e.name==="TimeoutError"?504:502)}
}
