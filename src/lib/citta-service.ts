const errors: Record<number,string> = {
  401:"Backend authentication failed.",403:"Access denied. Check this browser’s cookies.",
  404:"Conversation no longer available.",409:"Conversation changed. Review the latest messages.",
  422:"Invalid input. Check your message or settings.",429:"Rate limit reached. Please wait.",
};
export class ApiError extends Error {
  constructor(public status:number){
    super(errors[status] ?? "Service unavailable. Check history before resending.");
  }
}
export async function api<T>(op:string, fields:object={}):Promise<T>{
  const response=await fetch("/api/citta",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({...fields,op})}).catch(()=>{throw new ApiError(503)});
  if(!response.ok) throw new ApiError(response.status);
  return response.json();
}
