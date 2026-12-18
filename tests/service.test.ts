import { test } from "node:test";
import assert from "node:assert/strict";
import { MockCittaService } from "@/lib/citta-service";
import { emotionKeys } from "@/types/citta";

const service = new MockCittaService();

test("bounded transitions blend the previous vector with the stimulus", () => {
  const initial = service.initialState();
  const input = service.getStimulus("praise");
  const transition = service.transition(initial, "praise", .25);
  assert.equal(transition.id, 1);
  assert.equal(transition.previous, initial);
  for (const key of emotionKeys) {
    assert.equal(transition.current.affect[key], .25 * initial.affect[key] + .75 * input[key]);
  }
  assert.deepEqual(service.transition(initial, "praise", 1).current.affect, initial.affect);
  assert.deepEqual(service.transition(initial, "praise", 0).current.affect, input);
  assert.deepEqual(service.transition(initial, { ...input, joy: Infinity, fear: 4 }, 0).current.affect, { ...input, joy: 0, fear: 1 });
});

test("chat returns deterministic category estimates and supports alternate replies", async () => {
  const request = { session_id: "test", message: "I failed a task", previous_state: service.initialState(), variant: 0, persistence: .65 };
  const first = await service.chat(request);
  const second = await service.chat({ ...request, variant: 1 });
  assert.deepEqual(await service.chat(request), first);
  assert.equal(first.user_emotion.sadness, .81);
  assert.equal(first.action, "support");
  assert.equal(first.transition_id, second.transition_id);
  assert.notEqual(first.response, second.response);
  const branded = await service.chat({ ...request, message: "How does चित्त work?" });
  assert.match(branded.response, /^चित्त models a mind-moment/);
  assert.deepEqual(await service.chat({ ...request, message: "How does CITTA work?" }), branded);
  await assert.rejects(service.chat({ ...request, message: "   " }));
});

test("training is capped and generates normalized distributions and bounded rewards", () => {
  const weights = { helpfulness: .8, "factual accuracy": .9, "emotional appropriateness": .65, safety: 1 };
  const run = service.train(weights, 999);
  assert.equal(run.length, 100);
  assert.deepEqual(service.train(weights, 100), run);
  assert.ok(run[99].adaptive > run[0].adaptive);
  for (const sample of run) {
    const sum = Object.values(sample.distribution).reduce((total, value) => total + value, 0);
    assert.ok(Math.abs(sum - 1) < 1e-10);
    assert.ok([sample.fixed, sample.adaptive].every((reward) => reward >= 0 && reward <= 1));
  }
  const zero = service.train({ helpfulness: 0, "factual accuracy": 0, "emotional appropriateness": 0, safety: 0 }, 1)[0];
  assert.equal(zero.adaptive, 0);
  assert.deepEqual(zero.distribution, { support: .25, clarify: .25, inform: .25, reflect: .25 });
});
