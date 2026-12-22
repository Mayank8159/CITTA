import {test} from "node:test";
import assert from "node:assert/strict";
import {hybridMessage} from "../src/lib/hybrid-message";

test("only standalone social greetings use the V2 greeting handler",()=>{
  for(const text of ["how r u","How are you?","Hey, how R U doing today?!","how are u","Hi!"])
    assert.equal(hybridMessage(text),"Hello");
  for(const text of ["how r u trained?","Hi, calculate 2+2","What did we discuss?","I'm happy!"])
    assert.equal(hybridMessage(text),text);
});
