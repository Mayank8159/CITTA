import {test} from "node:test";
import assert from "node:assert/strict";
import {NextRequest} from "next/server";
import {POST} from "../src/app/api/citta/route";

test("rejects unauthorized and cross-origin operations",async()=>{
  process.env.CITTA_API_TOKEN="test";
  process.env.CITTA_API_URL="https://example.invalid";
  for(const op of ["get","state","trace","chat","delete","regenerate","feedback","memory","sessions","create"]){
    const req=new NextRequest("https://example.org/api/citta",{method:"POST",
      headers:{host:"example.org","content-type":"application/json","sec-fetch-site":"same-origin",origin:op==="create"?"https://other.example":"https://example.org"},
      body:JSON.stringify({op,id:"someone_else"})});
    assert.equal((await POST(req)).status,403);
  }
});

test("history only exposes titles with valid signed browser cookies",async t=>{
  process.env.CITTA_API_TOKEN="test";
  process.env.CITTA_API_URL="https://example.invalid";
  const request=(op:string,cookie="",id="mine")=>POST(new NextRequest("https://example.org/api/citta",{
    method:"POST",headers:{cookie,host:"example.org","content-type":"application/json","sec-fetch-site":"same-origin",origin:"https://example.org"},
    body:JSON.stringify({op,id})}));
  const upstream=t.mock.method(globalThis,"fetch",async (url:string,init:RequestInit)=>{
    assert.equal(init.cache,"no-store");
    if(init.method==="POST")return Response.json({id:"mine",turns:[]});
    if(url.endsWith("/sessions"))return Response.json({items:[{id:"other",title:"Private"},{id:"mine",title:"Mine",turns:[1]}]});
    return Response.json({step:2});
  });
  const created=await request("create");
  const cookie=created.headers.get("set-cookie")!;
  assert.match(cookie,/HttpOnly/i);
  assert.match(cookie,/Secure/i);
  const proof=cookie.split(";")[0];
  assert.deepEqual(await (await request("sessions",proof)).json(),[{id:"mine",title:"Mine"}]);
  assert.equal((await request("state",proof,"other")).status,403);
  assert.equal((await request("trace",proof)).status,200);
  assert.equal(upstream.mock.calls.at(-1)?.arguments[0],"https://example.invalid/sessions/mine/trace");
});
