import { test } from "node:test";
import assert from "node:assert/strict";
import { badges, dimensions, dominant, orbStyle } from "../src/lib/tone";

test("independent scores, threshold boundaries and supplied levels",()=>{
  const values={joy:.8121,calmness:.5329,fear:.35,anger:.7,sadness:.3499};
  const rows=dimensions(values,{joy:"moderate"});
  assert.deepEqual(rows.map(r=>[r.key,r.percent,r.level]),[
    ["joy","81.21%","moderate"],["sadness","34.99%","low"],["anger","70.00%","high"],
    ["fear","35.00%","moderate"],["calmness","53.29%","moderate"]
  ]);
  assert.equal(dominant(values)?.key,"joy");
  assert.notDeepEqual(orbStyle(values),orbStyle({...values,calmness:.6}));
});
test("missing and malformed estimates stay absent",()=>{
  assert.equal(dominant(undefined),undefined);
  assert.deepEqual(dimensions({joy:NaN,anger:-.1,calmness:2}),[]);
  assert.deepEqual(orbStyle(),{});
  assert.equal(dimensions({joy:0})[0].percent,"0.00%");
});
test("routing badges use metadata only",()=>{
  assert.deepEqual(badges({}),[]);
  assert.deepEqual(badges({routing:{style:"upbeat",style_source:"previous_turn",alternate:true}}),
    ["Upbeat response","Context-aware","Alternative response"]);
});
