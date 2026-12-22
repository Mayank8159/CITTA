import {test} from "node:test";
import assert from "node:assert/strict";
import {NextRequest} from "next/server";
import {POST} from "../src/app/api/v3/route";
import {metrics} from "../src/lib/v3-metrics";

test("V3 guards origins, isolates tenants, signs the browser ID and masks server errors",async t=>{
  process.env.CITTA_V3_URL="https://example.invalid";
  process.env.CITTA_V3_TOKEN="test-only";
  const send=(op:string,cookie="",origin="https://example.org")=>POST(new NextRequest("https://example.org/api/v3",{
    method:"POST",headers:{host:"example.org","content-type":"application/json","sec-fetch-site":"same-origin",origin,cookie,"X-Citta-Client":"forged"},
    body:JSON.stringify({op,session_id:"../x"})}));
  const ids:string[]=[];
  t.mock.method(globalThis,"fetch",async(_url:string,options:RequestInit)=>{
    const h=new Headers(options.headers);
    assert.equal(h.get("authorization"),"Bearer test-only");
    ids.push(h.get("x-citta-client")!);
    return ids.length===5?Response.json({secret:"oops"},{status:401}):Response.json([]);
  });
  assert.equal((await send("sessions","","https://evil.invalid")).status,403);
  assert.equal((await send("history")).status,422);
  const first=await send("sessions");
  const cookie=first.headers.get("set-cookie")!.split(";")[0];
  assert.match(first.headers.get("set-cookie")!,/HttpOnly/i);
  assert.match(ids[0],/^[a-f0-9]{64}$/);
  await send("sessions",cookie);
  await send("sessions");
  await send("sessions",cookie+"0");
  assert.equal(ids[0],ids[1]);
  assert.notEqual(ids[0],ids[2]);
  assert.notEqual(ids[0],ids[3]);
  assert.deepEqual(await (await send("sessions")).json(),{});
});

test("V3 metric imports reject private keys, missing fields and non-finite values",()=>{
  const row={version:3,stage:"pretraining",step:1,processed:50000100,stage_tokens:100,target:1000,train_loss:4,validation_loss:3,perplexity:20,lr:0.0001,grad_norm:1,tokens_s:100,peak_allocated:1,elapsed_s:1,checkpoint_bytes:1,eta_s:9};
  assert.equal(metrics(row),row);
  assert.throws(()=>metrics({...row,link:"private"}));
  assert.throws(()=>metrics({...row,lr:Infinity}));
  assert.throws(()=>metrics({}));
});
