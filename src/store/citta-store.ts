"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api, ApiError } from "@/lib/citta-service";
import type { ChatResponse, CognitiveState, EmotionVector, FeedbackRecord, FeedbackRequest, RewardSample, RewardWeights, Session, Stimulus, Transition } from "@/types/citta";

type Settings = { theme: "dark" | "light"; reducedMotion: boolean; typing: boolean; persistence: number; speed: number };

async function loadLabInput<T>(op:"initial"|"stimuli"):Promise<T> {
  try { return await api<T>(op); }
  catch(error) {
    if(!(error instanceof ApiError) || error.status<500) throw error;
    await new Promise(resolve=>setTimeout(resolve,1200));
    return api<T>(op);
  }
}
const defaults: Settings = { theme: "dark", reducedMotion: false, typing: true, persistence: .65, speed: 1 };
export const defaultWeights: RewardWeights = { helpfulness: .8, "factual accuracy": .9, "emotional appropriateness": .65, safety: 1 };
const defaultData = () => ({
  settings: defaults, sessions: [] as Session[], activeId: null as string | null,
  feedback: [] as FeedbackRecord[], hiddenMemory: [] as string[], transitions: [] as Omit<Transition,"previous">[],
  stimulus: "neutral" as Stimulus, weights: defaultWeights, rewards: [] as RewardSample[],
});
type Store = ReturnType<typeof defaultData> & {
  updateSettings: (settings: Partial<Settings>) => void;
  busy:boolean; error:string;
  status:"Connecting" | "Online" | "Offline" | "Reconnecting";
  model:string; version:string; checkConnection:()=>Promise<void>;
  syncSessions:()=>void; stale:string[]; init:()=>void; initLab:()=>void; baseline?:CognitiveState; presets?:Record<Stimulus,EmotionVector>; newSession:()=>void;
  selectSession: (id: string) => void;
  clearSession: (id: string) => void;
  clearSessions: () => void;
  send: (message: string, sessionId?: string) => Promise<void>;
  regenerate: (sessionId: string, turnId: string) => Promise<void>;
  rate: (request: FeedbackRequest) => void;
  hideMemory: (id: string) => void;
  resetMemory: () => void;
  setStimulus: (value: Stimulus) => void;
  step: (value?: Stimulus | EmotionVector) => void;
  resetSimulation: () => void;
  setWeights: (weights: RewardWeights) => void;
  train: (steps: number) => void;
  resetTraining: () => void;
  resetAll: () => void;
};
export const useCitta = create<Store>()(persist((set,get)=>{
  const forget=(id:string)=>set(s=>({sessions:s.sessions.filter(x=>x.id!==id),
    activeId:s.activeId===id?null:s.activeId,feedback:s.feedback.filter(x=>x.session_id!==id)}));
  async function refresh(id:string){
    try{
      const session=await api<Session>("get",{id});
      set(s=>({sessions:s.sessions.map(x=>x.id===id?session:x),stale:s.stale.filter(key=>key!==id)}));
    }catch(e){
      if(e instanceof ApiError && [403,404,410].includes(e.status)) forget(id);
      else set(s=>({stale:[...new Set([...s.stale,id])]}));
      throw e;
    }
  }
  async function run(task:()=>Promise<void>, recoverId?:string){
    if(get().busy) return;
    set({busy:true,error:""});
    try{await task()}
    catch(e){
      set({error:e instanceof Error?e.message:"Request failed."});
      if(e instanceof ApiError && e.status>=500) void get().checkConnection();
      if(recoverId && e instanceof ApiError && [403,404,410].includes(e.status)) forget(recoverId);
    }finally{set({busy:false})}
  }
  async function createSession(){
    const session=await api<Session>("create");
    set(s=>({sessions:[session,...s.sessions],activeId:session.id}));
    return session;
  }
  async function submit(message:string,id?:string,turnId?:string){
    if(get().busy) throw Error("Please wait.");
    await run(async()=>{
      const session=id?get().sessions.find(x=>x.id===id):await createSession();
      if(!session) throw new ApiError(404);
      if(get().stale.includes(session.id)) {
        await refresh(session.id);
        throw new ApiError(409);
      }
      const last=session.turns.at(-1);
      if(turnId && last?.reply?.response_id!==turnId) throw new ApiError(409);
      const variant=turnId && last?(last.variant??0)+1:0;
      const step=turnId?last?.reply?.transition.previous.step:last?.reply?.transition.current.step ?? 0;
      let reply:ChatResponse;
      try {
        reply=await api<ChatResponse>(turnId?"regenerate":"chat",{message,id:session.id,
        variant,step,persistence:get().settings.persistence});
        if (!reply?.response_id || !Number.isInteger(reply.transition?.current?.step)) throw new ApiError(502);
      } catch(e) {
        if (e instanceof ApiError && (e.status===409 || e.status>=500)) {
          // Never replay a write. Reconcile the full conversation, including any saved reply.
          if (e.status===409) await api("state",{id:session.id}).catch(()=>null);
          await refresh(session.id);
        } else if (e instanceof ApiError && [403,404,410].includes(e.status)) forget(session.id);
        throw e;
      }
      const turns=turnId?session.turns.slice(0,-1):session.turns;
      const updated={...session,title:turns.length?session.title:message.slice(0,50),
        turns:[...turns,{id:reply.response_id,message,reply,variant}]};
      set(s=>({sessions:s.sessions.map(x=>x.id===session.id?updated:x)}));
    });
    if(get().error) throw Error(get().error);
  }
  let checking=false;
  return {
    ...defaultData(),busy:false,error:"",status:"Connecting",model:"CITTA",version:"",stale:[],
    checkConnection:async()=>{
      if(checking) return;
      checking=true;
      if(get().status==="Offline") set({status:"Reconnecting"});
      try {
        const r=await api<{ready:boolean;version:string;name?:string;profile?:string}>("ready");
        const model=r.name?.replace(/^citta-/i,"CITTA ").replace(/-/g," ").replace(/\bmedium\b/i,"Medium")
          ?? (r.version==="baa38725e7dc197c"?"CITTA Medium v15":"CITTA "+(r.profile??""));
        set({status:r.ready && navigator.onLine?"Online":"Offline",model,version:r.version});
      } catch { set({status:"Offline"}); }
      finally { checking=false; }
    },
    syncSessions:()=>run(async()=>{
      const rows=await api<Pick<Session,"id"|"title">[]>("sessions");
      set(s=>({sessions:[...rows.filter(row=>!s.sessions.some(x=>x.id===row.id)).map(row=>({...row,turns:[]})),...s.sessions]}));
      const id=get().activeId;
      if(id) await refresh(id);
    }),
    init:()=>{
      set({error:""});
      const id=get().activeId;
      if(id) get().selectSession(id);
    },
    initLab:()=>{
      if(get().baseline && get().presets) return;
      set({error:""});
      void Promise.all([loadLabInput<CognitiveState>("initial"),loadLabInput<Record<Stimulus,EmotionVector>>("stimuli")])
        .then(([baseline,presets])=>set({baseline,presets}))
        .catch(()=>set({error:"Simulation unavailable. Please retry."}));
    },
    updateSettings:update=>set(s=>({settings:{...s.settings,...update}})),
    newSession:()=>run(createSessionAndFocus),
    selectSession:id=>run(async()=>{await refresh(id);set({activeId:id})}),
    clearSession:id=>run(async()=>{await api("delete",{id});forget(id)},id),
    clearSessions:()=>run(async()=>{for(const {id} of get().sessions){await api("delete",{id});forget(id)}}),
    send:submit,
    regenerate:(id,turnId)=>submit(get().sessions.find(s=>s.id===id)?.turns.at(-1)?.message??"",id,turnId),
    rate:request=>run(async()=>{
      const record=await api<FeedbackRecord>("feedback",{...request,id:request.session_id});
      set(s=>({feedback:[record,...s.feedback.filter(x=>x.response_id!==record.response_id)]}));
    },request.session_id),
    hideMemory:id=>set(s=>({hiddenMemory:[...s.hiddenMemory,id]})),
    resetMemory:()=>set({hiddenMemory:[]}),
    setStimulus:stimulus=>set({stimulus,transitions:[]}),
    step:value=>run(async()=>{
      const {stimulus,settings,transitions}=get();
      const sample=await api<Omit<Transition,"previous">>("simulate",{stimulus:value??stimulus,persistence:settings.persistence});
      if(get().transitions===transitions)set({transitions:[...transitions,sample].slice(-60)});
    }),
    resetSimulation:()=>set({transitions:[]}),
    setWeights:weights=>set({weights,rewards:[]}),
    train:steps=>run(async()=>{
      const weights=get().weights;
      const rewards=await api<RewardSample[]>("train",{steps,weights});
      if(get().weights===weights)set({rewards});
    }),
    resetTraining:()=>set({weights:defaultWeights,rewards:[]}),
    resetAll:()=>set({settings:defaults,transitions:[],weights:defaultWeights,rewards:[]}),
  };
  async function createSessionAndFocus(){await createSession()}
},{name:"citta-small-v1",skipHydration:true,partialize:({settings,sessions,activeId,feedback})=>({
  settings,activeId,feedback,sessions:sessions.map(({id,title})=>({id,title,turns:[]}))
})}));
