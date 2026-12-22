export async function v3<T>(op:string, fields:object={}):Promise<T>{
  const res=await fetch("/api/v3",{method:"POST",body:JSON.stringify({...fields,op}),
    headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(55000)});
  if(!res.ok) throw new Error(res.status===429?"Too many requests. Try again later.":res.status===422?"Check your message and settings.":res.status===404?"Conversation unavailable.":"V3 is unavailable. Check your history before resending.");
  return res.json();
}
