import {test} from "node:test";
import assert from "node:assert/strict";
import {NextRequest} from "next/server";
import {POST} from "../src/app/api/citta/route";

test("rejects unauthorized and cross-origin operations",async()=>{
  process.env.CITTA_API_TOKEN="test";
  process.env.CITTA_API_URL="https://example.invalid";
  for(const op of ["get","chat","delete","regenerate","feedback","memory","sessions","create"]){
    const req=new NextRequest("https://example.org/api/citta",{method:"POST",
      headers:{host:"example.org","content-type":"application/json","sec-fetch-site":"same-origin",origin:op==="create"?"https://other.example":"https://example.org"},
      body:JSON.stringify({op,id:"someone_else"})});
    assert.equal((await POST(req)).status,403);
  }
});