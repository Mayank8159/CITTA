const keys=["step","processed","stage_tokens","target","train_loss","validation_loss","perplexity","lr","grad_norm","tokens_s","peak_allocated","elapsed_s","checkpoint_bytes","eta_s"] as const;
export type Metrics={version:3;stage:string;gpu?:string}&Record<typeof keys[number],number>;

export function metrics(raw:unknown):Metrics {
  if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("Invalid metrics");
  const r=raw as Metrics;
  if(r.version!==3||!["pretraining","instruction","conversation","multilingual"].includes(r.stage)
    || (r.gpu!==undefined && !["T4","L4","A100","other"].includes(r.gpu))
    ||Object.keys(r).length!==keys.length+(Object.hasOwn(r,"gpu")?3:2)||!keys.every(k=>Object.hasOwn(r,k)&&Number.isFinite(r[k])&&r[k]>=0&&r[k]<=Number.MAX_SAFE_INTEGER)
    ||![r.step,r.processed,r.target,r.stage_tokens].every(Number.isSafeInteger)
    ||r.stage_tokens<=0||r.target<r.stage_tokens||r.perplexity<1||r.step<1||r.processed<50000000)
    throw Error("Invalid metrics");
  return r;
}
