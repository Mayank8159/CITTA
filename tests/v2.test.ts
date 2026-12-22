import {test} from "node:test";
import assert from "node:assert/strict";
import {NextRequest} from "next/server";
import {POST} from "../src/app/api/citta/route";

test("V2 auth failures are sanitized, invalid inputs rejected and retries bounded",async t=>{
  process.env.CITTA_V2_URL="https://example.invalid";
  process.env.CITTA_V2_TOKEN="test-only";
  const send=(op:string,message="Hello")=>POST(new NextRequest("https://example.org/api/citta",{
    method:"POST",headers:{host:"example.org","content-type":"application/json","sec-fetch-site":"same-origin",origin:"https://example.org"},
    body:JSON.stringify({op,message})}));
  let status=401;
  const upstream=t.mock.method(globalThis,"fetch",async()=>Response.json({detail:"private"},{status}));
  assert.equal((await send("v2Complete"," ")).status,422);
  const denied=await send("v2Metrics");
  assert.equal(denied.status,401);
  assert.deepEqual(await denied.json(),{});
  assert.equal(upstream.mock.callCount(),1);
  status=503;
  assert.equal((await send("v2Complete")).status,503);
  assert.equal(upstream.mock.callCount(),3);
  assert.equal((await send("v2Chat")).status,503);
  assert.equal(upstream.mock.callCount(),4);
});
